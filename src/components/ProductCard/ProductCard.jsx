import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import LazyImage from "../LazyImage/LazyImage";
import styles from "./ProductCard.module.css";

const normalizeColorValue = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200f\u200e]/g, "")
    .replace(/\s+/g, "");

const COLOR_RULES = [
  { hex: "#1f2f55", keywords: ["سرمه‌ای", "سرمه", "نیلی", "navy"] },
  {
    hex: "#7fd0df",
    keywords: ["آبی روشن", "آبی آسمانی", "فیروزه‌ای", "فیروزه", "lightblue", "turquoise"],
  },
  { hex: "#6f9b8a", keywords: ["یشمی", "یشم", "jade"] },
  { hex: "#7a8450", keywords: ["زیتونی", "olive"] },
  { hex: "#4a76b8", keywords: ["آبی", "blue"] },
  { hex: "#4c9a72", keywords: ["سبز", "green"] },
  { hex: "#e3c14f", keywords: ["زرد", "طلایی", "طلا", "gold", "yellow"] },
  { hex: "#d98548", keywords: ["نارنجی", "orange"] },
  { hex: "#8f2d3b", keywords: ["زرشکی", "عنابی", "مارون", "maroon", "burgundy"] },
  { hex: "#c94747", keywords: ["قرمز", "سرخ", "red"] },
  { hex: "#f2b6c1", keywords: ["صورتی", "پینک", "pink"] },
  { hex: "#b497cf", keywords: ["یاسی", "بنفش", "ارغوانی", "purple", "violet"] },
  {
    hex: "#8a5a44",
    keywords: ["نسکافه‌ای", "قهوه‌ای", "قهوه", "شکلاتی", "coffee", "brown"],
  },
  { hex: "#eadbc8", keywords: ["کرم", "cream"] },
  { hex: "#d9c3ad", keywords: ["بژ", "beige"] },
  { hex: "#f7f5f2", keywords: ["سفید", "white"] },
  { hex: "#222222", keywords: ["مشکی", "سیاه", "black"] },
  { hex: "#9aa0a6", keywords: ["طوسی", "خاکستری", "دودی", "gray", "grey"] },
  { hex: "#c7c9cc", keywords: ["نقره‌ای", "نقره", "silver"] },
].map((rule) => ({
  ...rule,
  keywords: rule.keywords.map(normalizeColorValue),
}));

const getColorHex = (colorName) => {
  const raw = String(colorName || "").trim();
  if (!raw) return null;

  if (
    /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw) ||
    /^rgba?\(/i.test(raw)
  ) {
    return raw;
  }

  const normalized = normalizeColorValue(raw);
  const matchedRule = COLOR_RULES.find((rule) =>
    rule.keywords.some((keyword) => normalized.includes(keyword))
  );

  return matchedRule?.hex || null;
};

const formatPrice = (price) => new Intl.NumberFormat("fa-IR").format(price);

const stripHtml = (value) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const ProductCard = ({ product, priority = false }) => {
  const [imageFailed, setImageFailed] = useState(false);

  const images = Array.isArray(product?.images) ? product.images : [];
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const imageUrl = images[0]?.image || "";
  const title = product?.title || "محصول راد گالری";
  const productSlug = product?.url_title || product?.title || "محصول";
  const productLink = `/productDetails/${productSlug}-${product?.id}`;

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  const prices = variants
    .map((variant) => Number(variant?.price))
    .filter((price) => Number.isFinite(price) && price > 0);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const maxPrice = prices.length ? Math.max(...prices) : null;
  const hasPriceRange = minPrice !== null && maxPrice > minPrice;

  const totalStock = variants.reduce(
    (sum, variant) => sum + (Number(variant?.stock) || 0),
    0
  );
  const isInStock = variants.length === 0 || totalStock > 0;

  const attributes = variants.flatMap((variant) =>
    Array.isArray(variant?.attributes) ? variant.attributes : []
  );
  const getUniqueAttributeValues = (names) => [
    ...new Set(
      attributes
        .filter((attribute) =>
          names.some((name) =>
            String(attribute?.attribute || "")
              .toLowerCase()
              .includes(name)
          )
        )
        .map((attribute) => String(attribute?.value || "").trim())
        .filter(Boolean)
    ),
  ];

  const colors = getUniqueAttributeValues(["رنگ", "color"]);
  const sizes = getUniqueAttributeValues(["سایز", "size", "اندازه"]);

  const promotion = Array.isArray(product?.promotions)
    ? product.promotions[0]
    : null;
  const badgeText =
    promotion?.title ||
    (promotion?.discount
      ? `${formatPrice(promotion.discount)}٪ تخفیف`
      : "");

  const descriptionText =
    stripHtml(product?.description).slice(0, 160) ||
    `${title} از محصولات راد گالری`;

  const imageSrc = imageUrl && !imageFailed ? imageUrl : "/images/logo.png";

  return (
    <article
      className={`${styles.card} ${!isInStock ? styles.outOfStock : ""}`}
      itemScope
      itemType="https://schema.org/Product"
    >
      <meta itemProp="description" content={descriptionText} />
      <meta itemProp="sku" content={String(product?.id || "")} />
      <meta itemProp="brand" content="راد گالری" />

      <Link
        to={productLink}
        className={styles.cardLink}
        itemProp="url"
        title={`مشاهده جزئیات ${title}`}
      >
        <div className={styles.imageWrap}>
          <LazyImage
            src={imageSrc}
            alt={`${title} - خرید از راد گالری`}
            className={styles.img}
            width="400"
            height="450"
            priority={priority}
            rootMargin="100px 0px"
            threshold={0.01}
            itemProp="image"
            onError={() => setImageFailed(true)}
          />

          {badgeText && (
            <span className={styles.badge}>{badgeText}</span>
          )}
          {!isInStock && (
            <span className={styles.soldOutBadge}>ناموجود</span>
          )}

          <span className={styles.quickView} aria-hidden="true">
            مشاهده محصول
            <FiArrowLeft />
          </span>
        </div>

        <div className={styles.body}>
          <h3 className={styles.title} itemProp="name">
            {title}
          </h3>

          {(colors.length > 0 || sizes.length > 0) && (
            <div className={styles.variantMeta}>
              {colors.length > 0 && (
                <span className={styles.colorDots}>
                  {colors.slice(0, 5).map((color) => {
                    const colorHex = getColorHex(color);
                    return (
                      <span
                        key={color}
                        className={`${styles.colorDot} ${
                          colorHex ? "" : styles.colorDotUnknown
                        }`}
                        title={color}
                        aria-label={`رنگ ${color}`}
                        style={
                          colorHex
                            ? { backgroundColor: colorHex }
                            : undefined
                        }
                      />
                    );
                  })}
                  {colors.length > 5 && (
                    <small>+{formatPrice(colors.length - 5)}</small>
                  )}
                </span>
              )}
              {sizes.length > 0 && (
                <span className={styles.sizesText}>
                  {formatPrice(sizes.length)} سایز
                </span>
              )}
            </div>
          )}

          <div
            className={styles.priceRow}
            {...(minPrice !== null
              ? {
                  itemProp: "offers",
                  itemScope: true,
                  itemType: "https://schema.org/Offer",
                }
              : {})}
          >
            {minPrice !== null && (
              <>
                <meta itemProp="priceCurrency" content="IRR" />
                <meta
                  itemProp="price"
                  content={String(Math.round(minPrice * 10))}
                />
                <link
                  itemProp="availability"
                  href={
                    isInStock
                      ? "https://schema.org/InStock"
                      : "https://schema.org/OutOfStock"
                  }
                />
              </>
            )}

            <span className={styles.price}>
              {minPrice !== null ? (
                <>
                  {hasPriceRange && (
                    <span className={styles.priceFrom}>از </span>
                  )}
                  {formatPrice(minPrice)}
                  <small> تومان</small>
                </>
              ) : (
                "استعلام قیمت"
              )}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
};

export default ProductCard;
