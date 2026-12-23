import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MdNewReleases } from "react-icons/md";
import { FiArrowLeft } from "react-icons/fi";
import { GrFormPrevious, GrFormNext } from "react-icons/gr";
import LazyImage from "../LazyImage/LazyImage";
import styles from "./NewArrivals.module.css";
import { API_URL } from "../../config";
import { fetchJson } from "../../utils/fetchJson";

const formatPrice = (price) => new Intl.NumberFormat("fa-IR").format(price);

const getBasePrice = (product) => {
  const prices = (product.variants || [])
    .map((variant) => Number(variant.price))
    .filter((price) => Number.isFinite(price) && price > 0);

  return prices.length ? Math.min(...prices) : 0;
};

const NewArrivals = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const sliderRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      try {
        const data = await fetchJson(
          `${API_URL}api/store/products/?order_by=-created_at&page_size=6`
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

  const newestProducts = useMemo(() => {
    return [...products]
      .filter((product) => getBasePrice(product) > 0)
      .sort((a, b) => {
        const dateA = new Date(a.created_at || 0).getTime();
        const dateB = new Date(b.created_at || 0).getTime();
        return dateB - dateA;
      })
      .slice(0, 6)
      .map((product) => ({
        product,
        price: getBasePrice(product),
      }));
  }, [products]);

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
      aria-labelledby="new-arrivals-title"
    >
      <div className={styles.header}>
        <div className={styles.headingGroup}>
          <span className={styles.iconBadge} aria-hidden="true">
            <MdNewReleases />
          </span>
          <div className={styles.headingText}>
            <div className={styles.titleRow}>
              <h2 id="new-arrivals-title" className={styles.title}>
                جدیدترین محصولات
              </h2>
              <span className={styles.badge}>تازه‌ترین‌ها</span>
            </div>
            <p className={styles.subtitle}>
              جدیدترین طرح‌ها و محصولات راد گالری را زودتر از همه ببینید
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
                <div className={styles.productCard} aria-hidden="true">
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
      ) : newestProducts.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <MdNewReleases />
          </span>
          <h3 className={styles.emptyTitle}>
            به‌زودی محصولات جدید اضافه می‌شوند
          </h3>
          <p className={styles.emptyText}>
            تازه‌ترین محصولات راد گالری به‌محض انتشار در همین بخش نمایش داده
            می‌شوند.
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
              {newestProducts.map(({ product, price }) => {
                const productLink = `/productDetails/${product.url_title}-${product.id}`;
                const image =
                  product.images?.[0]?.image || "/placeholder.jpg";

                return (
                  <div key={product.id} className={styles.slideItem}>
                    <article className={styles.productCard}>
                      <Link to={productLink} className={styles.cardLink}>
                        <div className={styles.imageWrap}>
                          <LazyImage
                            src={image}
                            alt={`${product.title} - جدیدترین محصولات راد گالری`}
                            className={styles.productImage}
                            width="400"
                            height="450"
                            rootMargin="150px 0px"
                          />
                          <span className={styles.newBadge}>جدید</span>
                        </div>

                        <div className={styles.cardBody}>
                          <h3 className={styles.productTitle}>
                            {product.title}
                          </h3>

                          <div className={styles.priceArea}>
                            <div className={styles.finalPriceRow}>
                              <span className={styles.finalPrice}>
                                {formatPrice(price)}
                              </span>
                              <span className={styles.currency}>تومان</span>
                            </div>
                            <span className={styles.viewIcon} aria-hidden="true">
                              <FiArrowLeft />
                            </span>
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

export default NewArrivals;
