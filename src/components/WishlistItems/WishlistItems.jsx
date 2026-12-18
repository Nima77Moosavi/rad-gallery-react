import React, { useContext } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiHeart,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";
import { FavoritesContext } from "../../context/FavoritesContext";
import styles from "./WishlistItems.module.css";

const formatPrice = (price) => {
  if (price === null || price === undefined || price === "") return "";
  const number = Number(price);
  if (!Number.isFinite(number)) return String(price);
  return `${number.toLocaleString("fa-IR")} تومان`;
};

const getProductLink = (item) => {
  const slug = item.url_title || item.title || "product";
  return `/productDetails/${slug}-${item.id}`;
};

const WishlistItems = () => {
  const { favorites, removeFavorite } = useContext(FavoritesContext);

  return (
    <div className={styles.wishlist}>
      <div className={styles.wishlistHeader}>
        <div className={styles.titleRow}>
          <span className={styles.titleIcon} aria-hidden="true">
            <FiHeart />
          </span>
          <div>
            <span className={styles.kicker}>پنل کاربری</span>
            <h3>علاقه‌مندی‌ها</h3>
          </div>
        </div>

        {favorites.length > 0 && (
          <span className={styles.itemCount}>
            {favorites.length.toLocaleString("fa-IR")} محصول
          </span>
        )}
      </div>

      {favorites.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <FiHeart />
          </span>
          <h4>لیست علاقه‌مندی‌های شما خالی است</h4>
          <p>
            محصولات مورد پسندتان را با زدن قلب در صفحه جزئیات محصول ذخیره کنید
            تا بعداً سریع‌تر آن‌ها را پیدا کنید.
          </p>
          <Link to="/shop" className={styles.shopLink}>
            <FiArrowLeft aria-hidden="true" />
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        <ul className={styles.wishlistList}>
          {favorites.map((item) => {
            const productLink = getProductLink(item);
            const title = item.title || "محصول راد گالری";
            const priceText = formatPrice(item.price);

            return (
              <li key={item.id} className={styles.wishlistItem}>
                <Link
                  to={productLink}
                  className={styles.itemLink}
                  aria-label={`مشاهده جزئیات ${title}`}
                >
                  <div className={styles.itemImage}>
                    {item.image ? (
                      <img src={item.image} alt={title} loading="lazy" />
                    ) : (
                      <FiShoppingBag aria-hidden="true" />
                    )}
                  </div>

                  <div className={styles.itemDetails}>
                    <h4 className={styles.itemName}>{title}</h4>
                    <div className={styles.itemBottomRow}>
                      {priceText && (
                        <span className={styles.itemPrice}>{priceText}</span>
                      )}
                      <span className={styles.viewDetails}>
                        مشاهده جزئیات
                        <FiArrowLeft aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>

                <button
                  type="button"
                  className={styles.deleteButton}
                  onClick={() => removeFavorite(item.id)}
                  aria-label={`حذف ${title} از لیست علاقه‌مندی‌ها`}
                >
                  <FiTrash2 aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default WishlistItems;
