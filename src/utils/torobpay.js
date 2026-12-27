import { API_URL } from "../config";
import axiosInstance from "./axiosInstance";

export const TOROBPAY_PENDING_PAYMENT_KEY =
  "rad_gallery_torobpay_pending_payment";

export const TOROBPAY_DEFAULT_TITLE = "خرید اقساطی با ترب پی";
export const TOROBPAY_DEFAULT_DESCRIPTION = "پرداخت اقساطی با ترب پی";

const toFiniteNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getCartItemAmount = (item) => {
  const price = toFiniteNumber(item?.product_variant?.price ?? item?.price);
  const quantity = toFiniteNumber(item?.quantity);
  if (price <= 0 || quantity <= 0) return 0;

  const promotions = item?.product_variant?.product?.promotions;
  const promotionDiscount =
    Array.isArray(promotions) && promotions.length > 0
      ? Math.min(Math.max(toFiniteNumber(promotions[0]?.discount), 0), 100)
      : 0;

  return price * (1 - promotionDiscount / 100) * quantity;
};

/**
 * Calculates the payable cart amount in the store currency (Toman).
 * Mirrors the backend order total calculation as closely as possible.
 */
export const getCartPayableAmount = (cart) => {
  if (!cart) return 0;

  const items = Array.isArray(cart.items) ? cart.items : [];
  const hasPromotion = items.some((item) => {
    const promotions = item?.product_variant?.product?.promotions;
    return (
      Array.isArray(promotions) &&
      promotions.some((promotion) => toFiniteNumber(promotion?.discount) > 0)
    );
  });

  if (!hasPromotion) {
    for (const candidate of [cart.final_total, cart.total]) {
      if (candidate !== null && candidate !== undefined && candidate !== "") {
        const amount = Math.round(toFiniteNumber(candidate));
        if (amount > 0) return amount;
      }
    }
  }

  if (items.length === 0) return 0;

  const itemsTotal = items.reduce(
    (total, item) => total + getCartItemAmount(item),
    0
  );
  const couponDiscount = Math.max(0, toFiniteNumber(cart.discount));

  return Math.max(0, Math.round(itemsTotal - couponDiscount));
};

export const getTorobPayEligibility = async (amount) => {
  const { data } = await axiosInstance.get(
    "/api/payments/torobpay/eligible/",
    {
      params: { amount },
    }
  );

  return {
    provider: "torobpay",
    eligible: data?.eligible === true,
    title_message:
      String(data?.title_message || "").trim() || TOROBPAY_DEFAULT_TITLE,
    description:
      String(data?.description || "").trim() || TOROBPAY_DEFAULT_DESCRIPTION,
    amount: toFiniteNumber(data?.amount ?? amount),
    gateway_amount: toFiniteNumber(data?.gateway_amount),
  };
};

export const createTorobPayPayment = async (shippingAddressId) => {
  const { data } = await axiosInstance.post(
    "/api/store/orders/create-pay/torobpay/",
    { shipping_address_id: shippingAddressId }
  );
  return data;
};

export const getTorobPayRedirectUrl = (payment) => {
  const candidates = [
    payment?.pay_url,
    payment?.paymentPageUrl,
    payment?.payment_url,
    payment?.payment_page_url,
    payment?.redirect_url,
  ];

  const url = candidates.find(
    (candidate) => typeof candidate === "string" && candidate.trim() !== ""
  );
  return url ? url.trim() : "";
};

export const getTorobPayPaymentStatus = async (paymentId) => {
  const response = await fetch(
    `${API_URL}api/payments/torobpay/status/${encodeURIComponent(
      paymentId
    )}/`,
    {
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || `Payment status request failed (${response.status})`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const getTorobPayCreateErrorMessage = (error) => {
  const status = error?.response?.status;

  if (!error?.response) {
    return "خطا در ارتباط با سرور. اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.";
  }

  switch (status) {
    case 400:
      return "اطلاعات سفارش برای پرداخت اقساطی کامل نیست یا مبلغ سفارش مجاز نیست. لطفاً اطلاعات حساب و آدرس خود را بررسی کنید.";
    case 401:
      return "نشست شما منقضی شده است. لطفاً دوباره وارد حساب کاربری خود شوید.";
    case 409:
      return "سفارش یا پرداخت دیگری برای این خرید در حال پردازش است. لطفاً وضعیت سفارش‌های خود را بررسی کنید یا دوباره تلاش کنید.";
    case 502:
      return "ارتباط با درگاه ترب پی برقرار نشد. لطفاً دوباره تلاش کنید یا روش پرداخت دیگری را انتخاب کنید.";
    case 503:
      return "پرداخت اقساطی ترب پی در حال حاضر فعال نیست. لطفاً روش پرداخت دیگری را انتخاب کنید.";
    default:
      return "شروع پرداخت اقساطی با ترب پی ممکن نشد. لطفاً دوباره تلاش کنید یا روش پرداخت دیگری را انتخاب کنید.";
  }
};

export const saveTorobPayPendingPayment = ({
  paymentId,
  orderId,
  amount,
} = {}) => {
  if (!paymentId) return;

  try {
    window.sessionStorage.setItem(
      TOROBPAY_PENDING_PAYMENT_KEY,
      JSON.stringify({
        provider: "torobpay",
        payment_id: paymentId,
        order_id: orderId ?? null,
        amount: amount ?? null,
        created_at: Date.now(),
      })
    );
  } catch (error) {
    console.warn("Could not save TorobPay pending payment:", error);
  }
};

export const getTorobPayPendingPayment = () => {
  try {
    const raw = window.sessionStorage.getItem(TOROBPAY_PENDING_PAYMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
};

export const clearTorobPayPendingPayment = () => {
  try {
    window.sessionStorage.removeItem(TOROBPAY_PENDING_PAYMENT_KEY);
  } catch {
    // Ignore storage restrictions (private mode, disabled storage, etc.)
  }
};
