export const PRICE_RANGES = [
  { value: "all", label: "همه قیمت‌ها" },
  { value: "under-1m", label: "زیر ۱ میلیون تومان" },
  { value: "1m-3m", label: "۱ تا ۳ میلیون تومان" },
  { value: "3m-6m", label: "۳ تا ۶ میلیون تومان" },
  { value: "over-6m", label: "بالای ۶ میلیون تومان" },
];

export const getProductPrice = (product) => {
  const variantPrices = (product?.variants || [])
    .map((variant) => Number(variant?.price))
    .filter((price) => Number.isFinite(price));

  if (variantPrices.length > 0) {
    return Math.min(...variantPrices);
  }

  const fallbackPrice = Number(product?.price);
  return Number.isFinite(fallbackPrice) ? fallbackPrice : 0;
};

export const matchesPriceRange = (price, priceRange) => {
  const value = Number(price) || 0;

  switch (priceRange) {
    case "under-1m":
      return value < 1000000;
    case "1m-3m":
      return value >= 1000000 && value < 3000000;
    case "3m-6m":
      return value >= 3000000 && value < 6000000;
    case "over-6m":
      return value >= 6000000;
    default:
      return true;
  }
};
