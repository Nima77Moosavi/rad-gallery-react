# TorobPay Frontend Handoff

Storefront integration guide for TorobPay credit-purchase checkout.

## Overview

Flow:

1. Frontend checks whether TorobPay is available for the cart total.
2. Customer selects TorobPay and submits checkout.
3. Backend creates the order + TorobPay payment and returns a `pay_url`.
4. Frontend redirects the browser to `pay_url` (TorobPay payment page).
5. After payment, TorobPay calls the backend callback; backend verifies the
   payment and redirects the browser to the storefront result page.
6. Result page reads query parameters and can confirm final payment status via
   the status endpoint.

The frontend never talks to TorobPay directly and never receives the TorobPay
callback.

---

## Authentication

All storefront endpoints below require the existing storefront JWT:

```http
Authorization: Bearer <access_token>
```

The status endpoint is currently public/read-only and does not require auth.

---

## 1. Check eligibility

Call this before showing the TorobPay option at checkout.

```http
GET /api/payments/torobpay/eligible/?amount=<amount_in_store_currency>
Authorization: Bearer <access_token>
```

### Query parameter

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `amount` | integer | yes | Payable order/cart total in the store currency (Toman in production). Not IRR. |

### Success response (`200`)

```json
{
  "provider": "torobpay",
  "eligible": true,
  "title_message": "خرید اقساطی با ترب پی",
  "description": "پرداخت اقساطی با ترب پی",
  "amount": 20000,
  "gateway_amount": 200000
}
```

- Show the TorobPay option **only when `eligible === true`**.
- Use `title_message` and `description` for the option label/help text.
- `amount` is the store-currency amount; `gateway_amount` is the IRR amount
  sent to TorobPay.

### Errors

| Status | Body | Meaning |
| --- | --- | --- |
| `400` | `{"error": "..."}` | Missing/invalid amount, or amount outside the allowed range |
| `401` | DRF auth error | Missing/expired storefront token |
| `502` | `{"error": "..."}` | TorobPay/provider error |
| `503` | `{"error": "..."}` | TorobPay is not configured on backend |

If eligibility fails, hide the TorobPay option or show a generic unavailable
message and keep other payment methods working.

### Amount limits

TorobPay requires:

- Minimum: **200,000 IRR** = **20,000 Toman** (default `PAYMENT_CURRENCY=IRT`)
- Maximum: **1,000,000,000 IRR** = **100,000,000 Toman**

For eligibility, send the same store-currency amount the backend will charge.

---

## 2. Create order + payment

Two equivalent endpoints are available:

### Dedicated TorobPay endpoint

```http
POST /api/store/orders/create-pay/torobpay/
Authorization: Bearer <access_token>
Content-Type: application/json
```

Body:

```json
{
  "shipping_address_id": 12
}
```

### Unified checkout endpoint

```http
POST /api/store/orders/create-pay/
Authorization: Bearer <access_token>
Content-Type: application/json
```

Body:

```json
{
  "shipping_address_id": 12,
  "provider": "torobpay"
}
```

`provider` also accepts `torob_pay`, `torob-pay`, or `torob`. Use the same
order body you already send for Zarinpal checkout; the only addition for
TorobPay on the unified endpoint is `provider: "torobpay"`.

### Prerequisites

Before calling create-pay, ensure:

- Cart is not empty.
- A valid `shipping_address_id` is selected for this customer.
- Customer profile has `first_name` and `last_name` set. The backend sends
  them as `customer_full_name` to TorobPay.
  - If missing, the customer can update them with
    `PATCH /api/store/customer/me/` before checkout.
  - Otherwise create-pay returns `400`.
- Order total (after discounts/shipping) is within the TorobPay limits above.

### Success response (`201`)

```json
{
  "order_id": 123,
  "provider": "torobpay",
  "payment_id": "0b9a8f6e-1234-4a5b-8c9d-0123456789ab",
  "payment_token": "abc123xyz",
  "pay_url": "https://cpg.torobpay.com/...",
  "payment_url": "https://cpg.torobpay.com/...",
  "payment_page_url": "https://cpg.torobpay.com/...",
  "redirect_url": "https://cpg.torobpay.com/...",
  "authority": "abc123xyz",
  "paymentToken": "abc123xyz",
  "paymentPageUrl": "https://cpg.torobpay.com/..."
}
```

The URL and token fields are aliases kept for compatibility. For the
storefront, use:

- `pay_url` (or `paymentPageUrl`) to redirect the browser.
- `payment_id` for the status endpoint.
- `order_id` is the numeric order primary key.

### Frontend redirect

```ts
window.location.href = data.pay_url;
```

Disable the pay button while the request is in flight to avoid duplicate
orders/payments.

### Errors

| Status | Shape / meaning |
| --- | --- |
| `400` | `{"error": "..."}` for missing checkout info, invalid/small amount, etc. DRF validation errors may also appear as field errors |
| `401` | Missing/expired authentication |
| `409` | Order/payment conflict |
| `502` | TorobPay unreachable or rejected the payment |
| `503` | TorobPay credentials not configured |

On any failed create-pay, the backend cancels the just-created order. Show a
clear message and let the customer try another method or retry.

---

## 3. Result page

Configured by backend `PAYMENT_RESULT_URL`.

Production default:

```text
https://rad-gallery-isf.ir/payment/result
```

After TorobPay callback processing, the backend redirects (`303`) the browser
to:

```text
/payment/result?status=success&order_id=123&payment_id=<uuid>
```

or on failure:

```text
/payment/result?status=failed&order_id=123&payment_id=<uuid>&error=<message>
```

The storefront needs a route for **`/payment/result`**.

### Query parameters

| Name | Description |
| --- | --- |
| `status` | `success` or `failed` |
| `order_id` | Numeric order primary key |
| `payment_id` | Payment UUID |
| `error` | Present on failure; human-readable error |

Treat `status=success` as an initial display hint; for reliability (e.g. page
refresh), confirm using the status endpoint below.

---

## 4. Check payment status

```http
GET /api/payments/torobpay/status/<payment_id>/
```

Response:

```json
{
  "id": "0b9a8f6e-1234-4a5b-8c9d-0123456789ab",
  "order_id": 123,
  "provider": "torobpay",
  "amount": 20000,
  "gateway_amount": 200000,
  "status": "paid",
  "provider_reference": "abc123xyz",
  "redirect_url": "https://cpg.torobpay.com/...",
  "settled_at": null,
  "created_at": "2026-12-26T18:00:00+03:30"
}
```

### Payment statuses

| Status | Meaning | Suggested UI |
| --- | --- | --- |
| `pending` | Payment attempt exists; not yet verified | Processing / poll again briefly |
| `paid` | Verified successfully; order is completed | Success page |
| `failed` | Payment failed or verification failed; order cancelled | Failure page / retry |
| `canceled` | Payment attempt cancelled | Failure page / retry |
| `settled` | Finalized with TorobPay by backend background job | Success page |

Notes:

- `paid` already proves successful verification. `settled` is a later
  backend/accounting step and not something the frontend has to trigger.
- On `paid`/`settled`, the backend has already consumed stock and cleared the
  customer cart.
- On success page, refresh cart/order state so the UI reflects the cleared
  cart and completed order.
- Result page should read `payment_id` from the query string if present; if
  missing, show a generic result message.

Status endpoint errors:

- `404` `{"error": "Payment not found"}` for unknown `payment_id`.
- `400`-level invalid UUID is also returned as `404`.

---

## 5. Suggested frontend flow

```text
Checkout page
  1. Have cart total + selected shipping address ready.
  2. Call GET /api/payments/torobpay/eligible/?amount=<total>.
  3. If eligible, show TorobPay option using title_message/description.
  4. On pay:
     - ensure customer has first_name/last_name
     - POST create-pay/torobpay with shipping_address_id
     - save payment_id in sessionStorage (optional, useful for refresh)
     - redirect to pay_url
  5. Handle 400/401/502/503 with clear user-facing messages.

/payment/result page
  1. Read status, order_id, payment_id, error from query string.
  2. If payment_id exists, call status endpoint to confirm.
  3. Show success for paid/settled; failure for failed/canceled.
  4. If pending, show processing and retry status once after a short delay.
  5. Refresh cart/order data and clear local pending state.
```

### TypeScript types

```ts
export type TorobPayEligibility = {
  provider: "torobpay";
  eligible: boolean;
  title_message: string;
  description: string;
  amount: number;
  gateway_amount: number;
};

export type TorobPayCreateResponse = {
  order_id: number;
  provider: "torobpay";
  payment_id: string;
  payment_token: string;
  pay_url: string;
  payment_url: string;
  payment_page_url: string;
  redirect_url: string;
  authority: string;
  paymentToken: string;
  paymentPageUrl: string;
};

export type TorobPayStatus =
  | "pending"
  | "paid"
  | "failed"
  | "canceled"
  | "settled";

export type TorobPayPaymentStatus = {
  id: string;
  order_id: number;
  provider: "torobpay";
  amount: number;
  gateway_amount: number;
  status: TorobPayStatus;
  provider_reference: string | null;
  redirect_url: string;
  settled_at: string | null;
  created_at: string;
};
```

### JavaScript examples

```ts
// Eligibility
const params = new URLSearchParams({ amount: String(cartTotal) });
const eligibilityRes = await fetch(
  `/api/payments/torobpay/eligible/?${params}`,
  {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  }
);
const eligibility = await eligibilityRes.json();

// Create payment
const createRes = await fetch("/api/store/orders/create-pay/torobpay/", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ shipping_address_id: selectedAddressId }),
});
if (!createRes.ok) {
  const { error } = await createRes.json().catch(() => ({}));
  throw new Error(error || "Payment could not be started.");
}
const payment = await createRes.json();
window.location.href = payment.pay_url;

// Status check
const statusRes = await fetch(
  `/api/payments/torobpay/status/${paymentId}/`
);
const paymentStatus = await statusRes.json();
```

### UX notes

- Do not show TorobPay if `eligible` is false or the request fails.
- The backend requires customer first/last name for TorobPay; guide new
  customers to fill their profile before checkout.
- `error` returned by the API may be English/provider text; show a friendly
  Persian message and log the raw value for support.
- The TorobPay payment page handles OTP and installment selection itself; the
  storefront only redirects and displays the result.
