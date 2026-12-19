export const shippingOptionLabels = {
  immediate: "ارسال فوری",
  working_days_10_15: "ارسال در ۱۰ تا ۱۵ روز کاری",
};

export const getShippingOptionLabel = (shippingOption) =>
  shippingOptionLabels[shippingOption] ?? shippingOptionLabels.immediate;
