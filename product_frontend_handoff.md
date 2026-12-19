# Product Update — Storefront Frontend Handoff

A new field was added to products:

## `shipping_option`

Type: `string` choice field

| Value | Meaning | Persian label |
| --- | --- | --- |
| `immediate` | Ships immediately | ارسال فوری |
| `working_days_10_15` | Ships within 10–15 working days | ارسال در ۱۰ تا ۱۵ روز کاری |

- Default value for existing/new products: `immediate`
- Invalid values are rejected by the admin API with `400`.
- This is a dispatch-time option, not a numeric shipping price.

## Where it is returned

The public storefront API now includes `shipping_option` in:

- `GET /api/store/products/` (product list)
- `GET /api/store/products/<id>/` (product detail)
- `GET /api/store/collections/<id>/products/` (collection products)
- Nested `product` inside variants (`GET /api/store/variants/` and product variants)

Example product payload:

```json
{
  "id": 29,
  "title": "Product name",
  "url_title": "product-name",
  "description": "Product description",
  "warranty": "Warranty text",
  "shipping_option": "working_days_10_15",
  "long_title": "Full product title",
  "order_count": 1,
  "promotions": [],
  "variants": [],
  "images": [],
  "reviews": [],
  "seo": {}
}
```

## Frontend usage

Suggested TypeScript type:

```ts
export type ShippingOption = "immediate" | "working_days_10_15";

export type Product = {
  // ...
  shipping_option: ShippingOption;
};
```

Suggested label map:

```ts
export const shippingOptionLabels: Record<ShippingOption, string> = {
  immediate: "ارسال فوری",
  working_days_10_15: "ارسال در ۱۰ تا ۱۵ روز کاری",
};
```

Use `shippingOptionLabels[product.shipping_option] ?? shippingOptionLabels.immediate`
so older/cached responses without the field still render safely.

Admin product create/update/list/detail endpoints and the `?shipping_option=`
filter also support this field.
