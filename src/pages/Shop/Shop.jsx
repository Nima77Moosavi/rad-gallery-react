import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { FiChevronDown, FiChevronRight, FiFilter } from "react-icons/fi";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import ProductCard from "../../components/ProductCard/ProductCard";
import ProductCardSkeleton from "../../components/ProductCard/ProductCard.Skeleton";
import styles from "./Shop.module.css";
import { API_URL } from "../../config";
import { normalizeDigits } from "../../utils/phone";

const PRICE_PRESETS = [
  { label: "زیر ۱ میلیون", min: "", max: "1000000" },
  { label: "۱ تا ۳ میلیون", min: "1000000", max: "3000000" },
  { label: "۳ تا ۶ میلیون", min: "3000000", max: "6000000" },
  { label: "بالای ۶ میلیون", min: "6000000", max: "" },
];

const buildNestedCollections = (flatCollections) => {
  if (!flatCollections || flatCollections.length === 0) return [];

  const map = {};
  const roots = [];

  flatCollections.forEach((collection) => {
    map[collection.id] = { ...collection, children: [] };
  });

  flatCollections.forEach((collection) => {
    if (collection.parent && map[collection.parent]) {
      map[collection.parent].children.push(map[collection.id]);
    } else {
      roots.push(map[collection.id]);
    }
  });

  return roots;
};

const Shop = () => {
  const [products, setProducts] = useState([]);
  const [nestedCollections, setNestedCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [expandedCollections, setExpandedCollections] = useState({});
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [priceError, setPriceError] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const activeOrder = searchParams.get("order_by") || "price";
  const appliedMinPrice = searchParams.get("min_price") || "";
  const appliedMaxPrice = searchParams.get("max_price") || "";
  const hasPriceFilter = Boolean(appliedMinPrice || appliedMaxPrice);

  useEffect(() => {
    setMinPrice(appliedMinPrice);
    setMaxPrice(appliedMaxPrice);
    setPriceError("");
  }, [appliedMinPrice, appliedMaxPrice]);

  useEffect(() => {
    if (!searchParams.get("order_by")) {
      const newParams = new URLSearchParams(searchParams);
      newParams.set("order_by", "price");
      setSearchParams(newParams);
    }
  }, [searchParams, setSearchParams]);

  const buildQueryString = () => {
    const qs = searchParams.toString();
    return qs ? `?${qs}&page=${page}` : `?page=${page}`;
  };

  useEffect(() => {
    if (!searchParams.get("order_by")) return undefined;

    let isMounted = true;

    const fetchProducts = async () => {
      setLoading(true);

      try {
        const query = buildQueryString();
        const response = await fetch(
          `${API_URL}api/store/products/${query}`
        );

        if (!response.ok) {
          if (response.status === 404) {
            if (isMounted) {
              setHasMore(false);
              setLoading(false);
            }
            return;
          }
          throw new Error("مشکل در دریافت محصولات");
        }

        const data = await response.json();
        if (!isMounted) return;

        setError(null);
        const results = Array.isArray(data) ? data : data.results || [];

        if (page === 1) {
          setProducts(results);
        } else {
          setProducts((prevProducts) => [...prevProducts, ...results]);
        }

        setHasMore(results.length > 0);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, page]);

  useEffect(() => {
    let isMounted = true;

    const fetchCollections = async () => {
      try {
        const response = await fetch(
          `${API_URL}api/store/collections/`
        );
        if (!response.ok) throw new Error("مشکل در دریافت مجموعه‌ها");
        const data = await response.json();
        if (!isMounted) return;
        const visibleCollections = (Array.isArray(data) ? data : data.results || []).filter(
          (collection) =>
            collection.id !== 4 && collection.title?.trim() !== "کیف و کفش"
        );
        setNestedCollections(buildNestedCollections(visibleCollections));
      } catch (err) {
        console.error("Error fetching collections:", err);
        if (isMounted) setError(err.message);
      }
    };

    fetchCollections();

    return () => {
      isMounted = false;
    };
  }, []);

  const filterByCollection = (collectionTitle) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("collection", collectionTitle);
    setSearchParams(newParams);
    setProducts([]);
    setPage(1);
    setShowFilters(false);
  };

  const toggleCollection = (collectionId) => {
    setExpandedCollections(prev => ({
      ...prev,
      [collectionId]: !prev[collectionId]
    }));
  };

  const CollectionItem = ({ collection, level = 0 }) => {
    const hasChildren = collection.children && collection.children.length > 0;
    const isExpanded = Boolean(expandedCollections[collection.id]);
    const isSelected =
      !hasChildren && searchParams.get("collection") === collection.title;

    return (
      <div key={collection.id} className={styles.collectionWrapper}>
        <button
          type="button"
          className={`${styles.collectionItem} ${
            level > 0 ? styles.subCollection : ""
          } ${isSelected ? styles.activeCollection : ""}`}
          style={
            level > 0
              ? { paddingRight: `${level * 20}px` }
              : undefined
          }
          onClick={() => {
            if (hasChildren) {
              toggleCollection(collection.id);
            } else {
              filterByCollection(collection.title);
            }
          }}
          aria-expanded={hasChildren ? isExpanded : undefined}
          aria-pressed={hasChildren ? undefined : isSelected}
        >
          {hasChildren ? (
            <span className={styles.collectionToggle} aria-hidden="true">
              {isExpanded ? <FiChevronDown /> : <FiChevronRight />}
            </span>
          ) : (
            <span className={styles.collectionTogglePlaceholder} />
          )}

          <span
            className={`${styles.collectionName} ${
              isExpanded ? styles.activeCollection : ""
            }`}
          >
            {collection.title}
            {level === 0 && (
              <span className={styles.collectionCount}>
                ({collection.children?.length || 0})
              </span>
            )}
          </span>
        </button>

        {hasChildren && isExpanded && (
          <div className={styles.subCollections}>
            {collection.children.map((child) => (
              <CollectionItem
                key={child.id}
                collection={child}
                level={level + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const sortCheapest = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("order_by", "price");
    setSearchParams(newParams);
    setProducts([]);
    setPage(1);
    setShowFilters(false);
  };

  const sortExpensive = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("order_by", "-price");
    setSearchParams(newParams);
    setProducts([]);
    setPage(1);
    setShowFilters(false);
  };

  const handlePriceInput = (setter) => (event) => {
    const value = normalizeDigits(event.target.value)
      .replace(/\D/g, "")
      .slice(0, 12);
    setter(value);
    setPriceError("");
  };

  const applyPriceFilter = (nextMin, nextMax) => {
    const normalizedMin = normalizeDigits(nextMin ?? "").replace(/\D/g, "");
    const normalizedMax = normalizeDigits(nextMax ?? "").replace(/\D/g, "");
    const min = normalizedMin === "" ? null : Number(normalizedMin);
    const max = normalizedMax === "" ? null : Number(normalizedMax);

    if (min !== null && max !== null && min > max) {
      setPriceError("حداقل قیمت نباید بیشتر از حداکثر قیمت باشد");
      return;
    }

    setMinPrice(normalizedMin);
    setMaxPrice(normalizedMax);
    setPriceError("");

    const newParams = new URLSearchParams(searchParams);
    if (min !== null) {
      newParams.set("min_price", String(min));
    } else {
      newParams.delete("min_price");
    }
    if (max !== null) {
      newParams.set("max_price", String(max));
    } else {
      newParams.delete("max_price");
    }

    if (newParams.toString() !== searchParams.toString()) {
      setSearchParams(newParams);
      setPage(1);
      setProducts([]);
    } else if (page !== 1) {
      setPage(1);
      setProducts([]);
    }
    setShowFilters(false);
  };

  const handlePriceSubmit = (event) => {
    event.preventDefault();
    applyPriceFilter(minPrice, maxPrice);
  };

  const clearPriceFilter = () => {
    setMinPrice("");
    setMaxPrice("");
    setPriceError("");

    if (!hasPriceFilter) return;

    const newParams = new URLSearchParams(searchParams);
    newParams.delete("min_price");
    newParams.delete("max_price");
    setSearchParams(newParams);
    setPage(1);
    setProducts([]);
    setShowFilters(false);
  };

  const renderPriceFilter = () => (
    <div className={styles.filterSection}>
      <h2 className={styles.sectionTitle}>
        <FiChevronDown aria-hidden="true" />
        محدوده قیمت
      </h2>

      <form className={styles.priceForm} onSubmit={handlePriceSubmit} noValidate>
        <div className={styles.priceInputs}>
          <label className={styles.priceField}>
            <span>از (تومان)</span>
            <input
              type="text"
              inputMode="numeric"
              className={styles.priceInput}
              value={minPrice}
              onChange={handlePriceInput(setMinPrice)}
              placeholder="0"
              aria-label="حداقل قیمت به تومان"
            />
          </label>
          <label className={styles.priceField}>
            <span>تا (تومان)</span>
            <input
              type="text"
              inputMode="numeric"
              className={styles.priceInput}
              value={maxPrice}
              onChange={handlePriceInput(setMaxPrice)}
              placeholder="0"
              aria-label="حداکثر قیمت به تومان"
            />
          </label>
        </div>

        {priceError && (
          <p className={styles.priceError} role="alert">
            {priceError}
          </p>
        )}

        <div className={styles.priceActions}>
          <button type="submit" className={styles.applyPriceButton}>
            اعمال قیمت
          </button>
          {hasPriceFilter && (
            <button
              type="button"
              className={styles.clearPriceButton}
              onClick={clearPriceFilter}
            >
              حذف
            </button>
          )}
        </div>
      </form>

      <div
        className={styles.pricePresets}
        role="group"
        aria-label="محدوده‌های قیمت پیشنهادی"
      >
        {PRICE_PRESETS.map((preset) => {
          const isActive =
            appliedMinPrice === preset.min && appliedMaxPrice === preset.max;
          return (
            <button
              key={preset.label}
              type="button"
              className={`${styles.pricePreset} ${
                isActive ? styles.pricePresetActive : ""
              }`}
              onClick={() => applyPriceFilter(preset.min, preset.max)}
              aria-pressed={isActive}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const observer = useRef();
  const lastProductElementRef = useCallback(
    (node) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((prevPage) => prevPage + 1);
        }
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore]
  );

  return (
    <div>
      <Header />
      <main className={styles.content}>
        <h1 className={styles.title}>فروشگاه</h1>

        {/* Mobile filters */}
        <div className={styles.filterDropdownMobile}>
          <button
            type="button"
            className={styles.filterToggleButton}
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-controls="mobile-shop-filters"
          >
            <FiFilter aria-hidden="true" />
            {showFilters ? "بستن فیلتر" : "فیلترها"}
          </button>
          {showFilters && (
            <div id="mobile-shop-filters" className={styles.dropdownFilters}>
              <div className={styles.filterSection}>
                <h2 className={styles.sectionTitle}>
                  <FiChevronDown aria-hidden="true" />
                  دسته‌بندی‌ها
                </h2>
                <div className={styles.collectionsList}>
                  {nestedCollections.length > 0 ? (
                    nestedCollections.map(collection => (
                      <CollectionItem key={collection.id} collection={collection} />
                    ))
                  ) : (
                    <p className={styles.noCollections}>دسته‌بندی‌ای یافت نشد</p>
                  )}
                </div>
              </div>

              {renderPriceFilter()}

              <div className={styles.filterSection}>
                <h2 className={styles.sectionTitle}>
                  <FiChevronDown aria-hidden="true" />
                  مرتب‌سازی
                </h2>
                <div className={styles.sortOptions}>
                  <button
                    type="button"
                    onClick={sortCheapest}
                    aria-pressed={activeOrder === "price"}
                    className={`${styles.sortButton} ${
                      activeOrder === "price" ? styles.activeSort : ""
                    }`}
                  >
                    ارزان‌ترین
                  </button>
                  <button
                    type="button"
                    onClick={sortExpensive}
                    aria-pressed={activeOrder === "-price"}
                    className={`${styles.sortButton} ${
                      activeOrder === "-price" ? styles.activeSort : ""
                    }`}
                  >
                    گران‌ترین
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <h2 className={styles.srOnly}>محصولات فروشگاه راد گالری</h2>

        <div className={styles.container}>
          <div className={styles.productContainer}>
            {loading && products.length === 0
              ? Array.from({ length: 10 }).map((_, index) => (
                  <ProductCardSkeleton key={`shop-skeleton-${index}`} />
                ))
              : products.map((product, index) => {
                  if (products.length === index + 1) {
                    return (
                      <div ref={lastProductElementRef} key={product.id}>
                        <ProductCard product={product} priority={index < 2} />
                      </div>
                    );
                  }
                  return (
                    <ProductCard
                      product={product}
                      key={product.id}
                      priority={index < 2}
                    />
                  );
                })}
            {loading && products.length > 0 && (
              <div className={styles.loading} role="status">
                در حال بارگذاری...
              </div>
            )}
            {error && (
              <div className={styles.error} role="alert">
                خطا: {error}
              </div>
            )}
            {!loading && !error && products.length === 0 && (
              <div className={styles.empty}>هیچ محصولی یافت نشد.</div>
            )}
            {!loading && !hasMore && products.length > 0 && (
              <div className={styles.endMessage}>
                هیچ محصول بیشتری موجود نیست
              </div>
            )}
          </div>

          {/* Desktop filters */}
          <div className={styles.sidebarContainer}>
            <div className={styles.sidebarInner}>
              <div className={styles.filterSection}>
                <h2 className={styles.sectionTitle}>
                  <FiChevronDown aria-hidden="true" />
                  دسته‌بندی‌ها
                </h2>
                <div className={styles.collectionsList}>
                  {nestedCollections.length > 0 ? (
                    nestedCollections.map(collection => (
                      <CollectionItem key={collection.id} collection={collection} />
                    ))
                  ) : (
                    <p className={styles.noCollections}>دسته‌بندی‌ای یافت نشد</p>
                  )}
                </div>
              </div>

              {renderPriceFilter()}

              <div className={styles.filterSection}>
                <h2 className={styles.sectionTitle}>
                  <FiChevronDown aria-hidden="true" />
                  مرتب‌سازی
                </h2>
                <div className={styles.sortOptions}>
                  <button
                    type="button"
                    onClick={sortCheapest}
                    aria-pressed={activeOrder === "price"}
                    className={`${styles.sortButton} ${
                      activeOrder === "price" ? styles.activeSort : ""
                    }`}
                  >
                    ارزان‌ترین
                  </button>
                  <button
                    type="button"
                    onClick={sortExpensive}
                    aria-pressed={activeOrder === "-price"}
                    className={`${styles.sortButton} ${
                      activeOrder === "-price" ? styles.activeSort : ""
                    }`}
                  >
                    گران‌ترین
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Shop;
