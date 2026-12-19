import React from 'react';
import { BsBoxSeam, BsTruck } from "react-icons/bs";
import styles from "./PriceBox.module.css";

const PriceBox = ({
  price,
  inventoryText,
  sizes,
  colors,
  selectedSize,
  selectedColor,
  onSizeChange,
  onColorChange,
  selectedShortening = "",
  onShorteningChange = () => {},
  shorteningCost = 250000,
  shippingLabel,
  onAddToCart,
  disabled
}) => {
  const formattedShorteningCost = new Intl.NumberFormat("fa-IR").format(
    shorteningCost
  );
  const isShorteningSelected = selectedShortening !== "";
  const shorteningOptions = [
    { value: "", label: "بدون کوتاهی" },
    { value: "5", label: "۵ سانت کوتاهی" },
    { value: "10", label: "۱۰ سانت کوتاهی" },
  ];

  return (
    <div className={styles.priceCard}>
      {/* بخش انتخاب سایز */}
      <div className={styles.selectorGroup}>
        <label htmlFor="size-select" className={styles.selectorLabel}>
          <span className={styles.selectorTitle}>انتخاب سایز</span>
          <select
            id="size-select"
            className={styles.selector}
            value={selectedSize}
            onChange={e => onSizeChange(e.target.value)}
          >
            <option value="">-- سایز را انتخاب کنید --</option>
            {sizes.map(size => (
              <option key={size} value={size} className={styles.dropdownOption}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* بخش انتخاب رنگ */}
      <div className={styles.selectorGroup}>
        <label htmlFor="color-select" className={styles.selectorLabel}>
          <span className={styles.selectorTitle}>انتخاب رنگ</span>
          <select
            id="color-select"
            className={styles.selector}
            value={selectedColor}
            onChange={e => onColorChange(e.target.value)}
          >
            <option value="">-- رنگ را انتخاب کنید --</option>
            {colors.map(color => (
              <option key={color} value={color} className={styles.dropdownOption}>
                {color}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* بخش انتخاب کوتاهی */}
      <div className={styles.selectorGroup}>
        <label htmlFor="shortening-select" className={styles.selectorLabel}>
          <span className={styles.selectorTitle}>کوتاهی</span>
          <select
            id="shortening-select"
            className={styles.selector}
            value={selectedShortening}
            onChange={e => onShorteningChange(e.target.value)}
            aria-describedby="shortening-hint"
          >
            {shorteningOptions.map(option => (
              <option
                key={option.value}
                value={option.value}
                className={styles.dropdownOption}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <p
          id="shortening-hint"
          className={`${styles.shorteningHint} ${
            isShorteningSelected ? styles.shorteningHintActive : ""
          }`}
          aria-live="polite"
        >
          {isShorteningSelected
            ? `${formattedShorteningCost} تومان هزینه کوتاهی به قیمت اضافه شد.`
            : `هزینه کوتاهی: ${formattedShorteningCost} تومان`}
        </p>
      </div>

      {/* بخش اطلاعات قیمت و موجودی */}
      <div className={styles.infoSection}>
        <div className={styles.inventoryBadge}>
          <BsBoxSeam className={styles.inventoryIcon} />
          <span className={styles.inventoryText}>{inventoryText}</span>
        </div>
        <div className={styles.priceTag}>{price} تومان</div>
      </div>

      {/* بخش اطلاعات ارسال */}
      {shippingLabel && (
        <div className={styles.shippingInfo}>
          <BsTruck className={styles.shippingIcon} aria-hidden="true" />
          <span className={styles.shippingLabel}>ارسال:</span>
          <span className={styles.shippingText}>{shippingLabel}</span>
        </div>
      )}

      {/* دکمه افزودن به سبد خرید */}
      <button
        className={styles.ctaButton}
        onClick={onAddToCart}
        disabled={disabled}
      >
        افزودن به سبد خرید
      </button>
    </div>
  );
};

export default PriceBox;