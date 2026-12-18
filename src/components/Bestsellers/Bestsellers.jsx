import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { MdTrendingUp } from "react-icons/md";
import { GrFormPrevious, GrFormNext } from "react-icons/gr";
import ProductCard from "../ProductCard/ProductCard";
import ProductCardSkeleton from "../ProductCard/ProductCard.Skeleton"; // import اسکلتون
import styles from "./Bestsellers.module.css";
import { API_URL } from "../../config";
import { fetchJson } from "../../utils/fetchJson";

const Bestsellers = () => {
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
        if (isMounted) setProducts(list.slice(0, 6));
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

  const slide = (dir) => {
    const wrapper = sliderRef.current;
    if (!wrapper) return;
    const slider = wrapper.querySelector(`.${styles.slider}`);
    const first = slider?.children[0];
    if (!first) return;

    const itemW = first.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(slider).gap) || 0;

    wrapper.scrollBy({
      left: (itemW + gap) * dir,
      behavior: "smooth",
    });
  };

  if (error) return <div className={styles.error}>خطا: {error}</div>;

  return (
    <section
      className={styles.bestsellersContainer}
      aria-labelledby="bestsellers-title"
    >
      {/* HEADER */}
      <div className={styles.header}>
        <div className={styles.titleContainer}>
          <span className={styles.iconBadge} aria-hidden="true">
            <MdTrendingUp />
          </span>
          <div className={styles.headingText}>
            <span className={styles.kicker}>انتخاب مشتریان</span>
            <h2 id="bestsellers-title" className={styles.title}>
              محصولات پرفروش
            </h2>
            <p className={styles.subtitle}>
              محبوب‌ترین لباس‌ها و اکسسوری‌های راد گالری
            </p>
          </div>
        </div>
        <Link to="/shop" className={styles.shopLink}>
          مشاهده همه محصولات
        </Link>
      </div>

      {/* ARROWS */}
      <button
        className={styles.arrowLeft}
        onClick={() => slide(1)}
        aria-label="قبلی"
      >
        <GrFormNext />
      </button>
      <button
        className={styles.arrowRight}
        onClick={() => slide(-1)}
        aria-label="بعدی"
      >
        <GrFormPrevious />
      </button>

      {/* SLIDER */}
      <div className={styles.sliderWrapper} ref={sliderRef}>
        <div className={styles.slider}>
          {loading
            ? // نمایش اسکلتون‌ها در حالت لودینگ
              Array(3)
                .fill(0)
                .map((_, index) => (
                  <div key={index} className={styles.slideItem}>
                    <ProductCardSkeleton />
                  </div>
                ))
            : // نمایش محصولات واقعی پس از لودینگ
              products.map((product) => (
                <div key={product.id} className={styles.slideItem}>
                  <ProductCard product={product} />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
};

export default Bestsellers;
