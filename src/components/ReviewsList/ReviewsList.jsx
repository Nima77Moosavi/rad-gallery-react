import React from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiMessageCircle } from "react-icons/fi";
import styles from "./ReviewsList.module.css";

const ReviewsList = () => {
  const reviews = [];

  return (
    <div className={styles.reviews}>
      <header className={styles.reviewsHeader}>
        <div className={styles.titleRow}>
          <span className={styles.titleIcon} aria-hidden="true">
            <FiMessageCircle />
          </span>
          <div>
            <span className={styles.kicker}>پنل کاربری</span>
            <h3>دیدگاه‌های من</h3>
          </div>
        </div>
        {reviews.length > 0 && (
          <span className={styles.countBadge}>
            {reviews.length.toLocaleString("fa-IR")} دیدگاه
          </span>
        )}
      </header>

      {reviews.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <FiMessageCircle />
          </span>
          <h4>هنوز دیدگاهی ثبت نکرده‌اید</h4>
          <p>
            پس از خرید محصولات، می‌توانید دیدگاه و امتیاز خود را درباره آن‌ها
            ثبت کنید تا به دیگران در انتخاب بهتر کمک شود.
          </p>
          <Link to="/shop" className={styles.shopLink}>
            <FiArrowLeft aria-hidden="true" />
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        <ul className={styles.reviewsList}>
          {reviews.map((review) => (
            <li key={review.id} className={styles.reviewItem}>
              <div className={styles.reviewHeader}>
                <strong>محصول:</strong>
                <span>{review.product || "محصول راد گالری"}</span>
              </div>
              <p className={styles.reviewBody}>
                <strong>دیدگاه:</strong>
                <span>{review.comment || "—"}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ReviewsList;
