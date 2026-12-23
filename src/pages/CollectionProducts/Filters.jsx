import React, { useCallback } from "react";
import styles from "./CollectionProducts.module.css";
import { PRICE_RANGES } from "../../utils/priceRanges";

const Filters = ({ 
  sortOption, 
  priceRange, 
  onSortChange, 
  onPriceFilterChange 
}) => {
  const handleSortChange = useCallback((e) => {
    onSortChange(e.target.value);
  }, [onSortChange]);

  const handlePriceFilterChange = useCallback((e) => {
    onPriceFilterChange(e.target.value);
  }, [onPriceFilterChange]);

  return (
    <div className={styles.filters}>
      <div className={styles.filterGroup}>
        <label htmlFor="sort">مرتب‌سازی:</label>
        <select
          id="sort"
          value={sortOption}
          onChange={handleSortChange}
          className={styles.select}
        >
          <option value="newest">جدیدترین</option>
          <option value="oldest">قدیمی‌ترین</option>
          <option value="price-high">گران‌ترین</option>
          <option value="price-low">ارزان‌ترین</option>
        </select>
      </div>

      <div className={styles.filterGroup}>
        <label htmlFor="price">محدوده قیمت:</label>
        <select
          id="price"
          value={priceRange}
          onChange={handlePriceFilterChange}
          className={styles.select}
        >
          {PRICE_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default React.memo(Filters);
