import React from "react";
import styles from "./ProductCard.module.css";

const ProductCardSkeleton = () => {
  return (
    <div className={styles.card} aria-hidden="true">
      <div
        className={`${styles.imageWrap} ${styles.skeleton} ${styles.skeletonImage}`}
      />
      <div className={styles.skeletonBody}>
        <div className={`${styles.skeleton} ${styles.skeletonTitle}`} />
        <div className={`${styles.skeleton} ${styles.skeletonMeta}`} />
        <div className={`${styles.skeleton} ${styles.skeletonLine}`} />
        <div className={`${styles.skeleton} ${styles.skeletonPrice}`} />
      </div>
    </div>
  );
};

export default ProductCardSkeleton;
