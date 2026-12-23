import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import ProductCard from "../../components/ProductCard/ProductCard";
import styles from "./GiftSelector.module.css";
import { API_URL } from "../../config";
import { fetchJson } from "../../utils/fetchJson";
import { getProductPrice, matchesPriceRange } from "../../utils/priceRanges";
import { useSeo } from "../../utils/seo";

const GIFT_RANGES = [
  {
    id: "under-1m",
    label: "زیر ۱ میلیون",
    title: "هدایای زیر ۱ میلیون تومان",
    min: 0,
    max: 1000000,
  },
  {
    id: "1m-3m",
    label: "۱ تا ۳ میلیون",
    title: "هدایای ۱ تا ۳ میلیون تومان",
    min: 1000000,
    max: 3000000,
  },
  {
    id: "3m-6m",
    label: "۳ تا ۶ میلیون",
    title: "هدایای ۳ تا ۶ میلیون تومان",
    min: 3000000,
    max: 6000000,
  },
  {
    id: "over-6m",
    label: "بالای ۶ میلیون",
    title: "هدایای بالای ۶ میلیون تومان",
    min: 6000000,
    max: null,
  },
];

const buildShopLink = (range) => {
  const params = new URLSearchParams();
  if (range.min > 0) params.set("min_price", String(range.min));
  if (range.max !== null) params.set("max_price", String(range.max));
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
};

const GiftSelector = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);
  const [selectedRange, setSelectedRange] = useState(GIFT_RANGES[0].id);

  useSeo({
    title: "کادو چی بخرم؟ | انتخاب هدیه بر اساس بودجه - راد گالری",
    description:
      "راهنمای انتخاب کادو و هدیه از راد گالری بر اساس محدوده قیمت؛ از هدایای زیر یک میلیون تا بالای شش میلیون تومان.",
    path: "/gift-selector",
    keywords: [
      "کادو چی بخرم",
      "هدیه چی بخرم",
      "انتخاب کادو",
      "خرید هدیه",
      "هدیه ارزان",
      "راد گالری",
    ],
  });

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await fetchJson(
          `${API_URL}api/store/products/?page_size=100`
        );
        const list = Array.isArray(data) ? data : data.results || [];
        if (isMounted) setProducts(list);
      } catch {
        if (isMounted) setError("خطا در دریافت محصولات. لطفاً دوباره تلاش کنید.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [loadKey]);

  const sections = useMemo(
    () =>
      GIFT_RANGES.map((range) => ({
        ...range,
        products: products
          .filter((product) =>
            matchesPriceRange(getProductPrice(product), range.id)
          )
          .sort((a, b) => {
            const discountA = Array.isArray(a.promotions)
              ? Number(a.promotions[0]?.discount) || 0
              : 0;
            const discountB = Array.isArray(b.promotions)
              ? Number(b.promotions[0]?.discount) || 0
              : 0;
            if (discountB !== discountA) return discountB - discountA;
            return (
              new Date(b.created_at || 0).getTime() -
              new Date(a.created_at || 0).getTime()
            );
          })
          .slice(0, 5),
      })),
    [products]
  );

  const handleRangeSubmit = (event) => {
    event.preventDefault();
    const range = GIFT_RANGES.find((item) => item.id === selectedRange);
    if (range) navigate(buildShopLink(range));
  };

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="gift-page-title">
          <h1 id="gift-page-title" className={styles.title}>
            هدیه چی بخرم؟
          </h1>
          <p className={styles.subtitle}>محدوده قیمت را انتخاب کنید</p>

          <form className={styles.giftForm} onSubmit={handleRangeSubmit}>
            <div
              className={styles.rangeOptions}
              role="radiogroup"
              aria-label="انتخاب محدوده قیمت هدیه"
            >
              {GIFT_RANGES.map((range) => {
                const isSelected = selectedRange === range.id;
                return (
                  <label
                    key={range.id}
                    className={`${styles.rangeOption} ${
                      isSelected ? styles.rangeOptionActive : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="gift-price-range"
                      value={range.id}
                      checked={isSelected}
                      onChange={() => setSelectedRange(range.id)}
                      className={styles.rangeInput}
                    />
                    <span className={styles.radioMark} aria-hidden="true" />
                    <span className={styles.rangeLabel}>{range.label}</span>
                  </label>
                );
              })}
            </div>

            <button type="submit" className={styles.submitButton}>
              مشاهده گزینه‌ها
            </button>
          </form>
        </section>

        {loading ? (
          <div className={styles.stateBox} role="status">
            در حال آماده‌سازی هدایا...
          </div>
        ) : error ? (
          <div className={styles.stateBox} role="alert">
            <p>{error}</p>
            <button
              type="button"
              className={styles.retryButton}
              onClick={() => setLoadKey((key) => key + 1)}
            >
              تلاش دوباره
            </button>
          </div>
        ) : (
          <div className={styles.sections}>
            {sections.map((section, sectionIndex) => (
              <section
                key={section.id}
                className={styles.giftSection}
                aria-labelledby={`gift-section-${section.id}`}
              >
                <div className={styles.sectionHeader}>
                  <h2
                    id={`gift-section-${section.id}`}
                    className={styles.sectionTitle}
                  >
                    {section.title}
                  </h2>
                  <Link
                    to={buildShopLink(section)}
                    className={styles.viewAll}
                  >
                    مشاهده همه
                  </Link>
                </div>

                {section.products.length > 0 ? (
                  <div className={styles.cardsGrid}>
                    {section.products.map((product, index) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        priority={sectionIndex === 0 && index < 2}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyRange}>
                    در این محدوده قیمتی فعلاً محصولی موجود نیست.
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default GiftSelector;
