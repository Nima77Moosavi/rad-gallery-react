import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MdLocalFireDepartment, MdOutlineLocalOffer } from "react-icons/md";
import { FiArrowLeft } from "react-icons/fi";
import { GrFormPrevious, GrFormNext } from "react-icons/gr";
import LazyImage from "../LazyImage/LazyImage";
import styles from "./DailyOffers.module.css";
import { API_URL } from "../../config";
import { fetchJson } from "../../utils/fetchJson";

const formatPrice = (price) => new Intl.NumberFormat("fa-IR").format(price);

const getBestPromotion = (product) => {
  const promotions = Array.isArray(product.promotions)
    ? product.promotions
    : [];

  return promotions.reduce((best, promotion) => {
    const discount = Number(promotion?.discount) || 0;
    if (discount <= 0) return best;
    if (!best || discount > (Number(best.discount) || 0)) return promotion;
    return best;
  }, null);
};

const getBasePrice = (product) => {
  const prices = (product.variants || [])
    .map((variant) => Number(variant.price))
    .filter((price) => Number.isFinite(price) && price > 0);

  return prices.length ? Math.min(...prices) : 0;
};

const DailyOffers = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const sliderRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      try {
        const data = await fetchJson(
          `${API_URL}api/store/products/?page_size=100`
        );
        const list = Array.isArray(data) ? data : data.results || [];
        if (isMounted) setProducts(list);
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const offers = useMemo(
    () =>
      products
        .map((product) => {
          const promotion = getBestPromotion(product);
          const discount = Number(promotion?.discount) || 0;
          const basePrice = getBasePrice(product);
          if (!promotion || discount <= 0 || !basePrice) return null;

          const finalPrice = Math.round(basePrice * (1 - discount / 100));
          return {
            product,
            discount: Math.min(Math.round(discount), 100),
            basePrice,
            finalPrice,
            promotionTitle: promotion.title || "تخفیف ویژه",
          };
        })
        .filter(Boolean)
        .sort((a, b) => b.discount - a.discount)
        .slice(0, 6),
    [products]
  );

  const slide = (dir) => {
    const wrapper = sliderRef.current;
    if (!wrapper) return;

    const slider = wrapper.querySelector(`.${styles.slider}`);
    const first = slider?.children[0];
    if (!first) return;

    const itemWidth = first.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(slider).gap) || 16;
    const step = itemWidth + gap;

    wrapper.scrollBy({
      left: dir > 0 ? -step : step,
      behavior: "smooth",
    });
  };

  if (error) return null;

  return (
    <section
      className={styles.section}
      aria-labelledby="daily-offers-title"
    >
      <div className={styles.header}>
        <div className={styles.headingGroup}>
          <span className={styles.iconBadge} aria-hidden="true">
            <MdLocalFireDepartment />
          </span>
          <div className={styles.headingText}>
            <div className={styles.titleRow}>
              <h2 id="daily-offers-title" className={styles.title}>
                تخفیف روز
              </h2>
              <span className={styles.badge}>پیشنهاد ویژه امروز</span>
            </div>
            <p className={styles.subtitle}>
              محصولات منتخب با تخفیف‌های جذاب، فقط برای امروز
            </p>
          </div>
        </div>

        <Link to="/shop" className={styles.shopLink}>
          مشاهده همه محصولات
          <FiArrowLeft aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div className={styles.sliderWrapper}>
          <div className={styles.slider}>
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className={styles.slideItem}>
                <div className={styles.offerCard} aria-hidden="true">
                  <div className={`${styles.imageWrap} ${styles.skeletonImage}`} />
                  <div className={styles.cardBody}>
                    <span className={`${styles.skeletonLine} ${styles.skeletonLineWide}`} />
                    <span className={`${styles.skeletonLine} ${styles.skeletonLineShort}`} />
                    <span className={`${styles.skeletonLine} ${styles.skeletonPrice}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : offers.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <MdOutlineLocalOffer />
          </span>
          <h3 className={styles.emptyTitle}>
            تخفیف‌های ویژه امروز به‌زودی اعلام می‌شوند
          </h3>
          <p className={styles.emptyText}>
            به‌محض فعال شدن تخفیف محصولات، پیشنهادهای روز در همین بخش نمایش
            داده می‌شوند.
          </p>
        </div>
      ) : (
        <div className={styles.sliderArea}>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowRight}`}
            onClick={() => slide(-1)}
            aria-label="محصول قبلی"
          >
            <GrFormPrevious />
          </button>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowLeft}`}
            onClick={() => slide(1)}
            aria-label="محصول بعدی"
          >
            <GrFormNext />
          </button>

          <div className={styles.sliderWrapper} ref={sliderRef}>
            <div className={styles.slider}>
              {offers.map((offer) => {
                const {
                  product,
                  discount,
                  basePrice,
                  finalPrice,
                  promotionTitle,
                } = offer;
                const productLink = `/productDetails/${product.url_title}-${product.id}`;
                const image =
                  product.images?.[0]?.image || "/placeholder.jpg";

                return (
                  <div key={product.id} className={styles.slideItem}>
                    <article className={styles.offerCard}>
                      <Link to={productLink} className={styles.cardLink}>
                        <div className={styles.imageWrap}>
                          <LazyImage
                            src={image}
                            alt={`${product.title} - تخفیف روز راد گالری`}
                            className={styles.productImage}
                            width="400"
                            height="412"
                            rootMargin="150px 0px"
                          />
                          <span className={styles.discountBadge}>
                            {new Intl.NumberFormat("fa-IR").format(discount)}٪
                            تخفیف
                          </span>
                          <span className={styles.promotionChip}>
                            {promotionTitle}
                          </span>
                        </div>

                        <div className={styles.cardBody}>
                          <h3 className={styles.productTitle}>
                            {product.title}
                          </h3>

                          <div className={styles.priceArea}>
                            <span className={styles.oldPrice}>
                              {formatPrice(basePrice)}
                            </span>
                            <div className={styles.finalPriceRow}>
                              <span className={styles.finalPrice}>
                                {formatPrice(finalPrice)}
                              </span>
                              <span className={styles.currency}>تومان</span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default DailyOffers;
