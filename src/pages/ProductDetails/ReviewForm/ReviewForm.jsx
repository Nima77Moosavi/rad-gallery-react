import { useState } from "react";
import { FaStar } from "react-icons/fa";
import { FiEdit3 } from "react-icons/fi";
import styles from "./ReviewForm.module.css";

const ReviewForm = ({ productId, onSubmit }) => {
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!rating) {
      setError("لطفا امتیاز دهید");
      return;
    }

    if (!comment.trim()) {
      setError("لطفا نظر خود را بنویسید");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      if (onSubmit) {
        await onSubmit({ productId, rating, comment });
      }

      setSuccess(true);
      setComment("");
      setRating(0);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setError("خطا در ارسال نظر");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      className={styles.reviewFormSection}
      aria-labelledby="review-form-title"
    >
      <h3 id="review-form-title" className={styles.reviewFormTitle}>
        <FiEdit3 className={styles.titleIcon} aria-hidden="true" />
        ثبت دیدگاه
      </h3>

      <span className={styles.reviewFormHint}>
        تجربه خود از این محصول را با دیگران به اشتراک بگذارید.
      </span>

      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <div className={styles.ratingRow}>
          <span className={styles.ratingLabel}>امتیاز شما:</span>
          <div
            className={styles.ratingStars}
            role="radiogroup"
            aria-label="امتیاز به محصول"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                className={`${styles.starButton} ${
                  star <= (hoverRating || rating) ? styles.starFilled : ""
                }`}
                onClick={() => {
                  setRating(star);
                  setError(null);
                }}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                aria-label={`${star.toLocaleString("fa-IR")} ستاره`}
                aria-pressed={rating >= star}
              >
                <FaStar aria-hidden="true" />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <span className={styles.ratingValue}>
              {rating.toLocaleString("fa-IR")} از ۵
            </span>
          )}
        </div>

        <label htmlFor="review-comment" className={styles.srOnly}>
          متن دیدگاه
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            setError(null);
          }}
          placeholder="تجربه خود را از این محصول بنویسید..."
          className={styles.textarea}
          rows={4}
        />

        <div className={styles.footer}>
          <button
            type="submit"
            disabled={isSubmitting}
            className={styles.submitButton}
          >
            {isSubmitting ? "در حال ارسال..." : "ثبت دیدگاه"}
          </button>

          <div className={styles.feedback} aria-live="polite">
            {error && (
              <span className={styles.error} role="alert">
                {error}
              </span>
            )}
            {success && (
              <span className={styles.success}>
                دیدگاه شما با موفقیت ثبت شد.
              </span>
            )}
          </div>
        </div>
      </form>
    </section>
  );
};

export default ReviewForm;
