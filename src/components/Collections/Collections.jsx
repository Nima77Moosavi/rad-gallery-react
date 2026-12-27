import React, { useEffect, useState } from "react";
import { FiGrid } from "react-icons/fi";
import styles from "./Collections.module.css";
import CollectionCard from "../CollectionCard/CollectionCard";
import CollectionCardSkeleton from "../CollectionCard/CollectionCard.Skeleton.jsx";
import { API_URL } from "../../config";
import { fetchJson } from "../../utils/fetchJson";

// نسخه‌های بهینه‌شده تصاویر فعلی دسته‌بندی‌ها؛ در صورت تغییر تصویر در سرور، نسخه اصلی نمایش داده می‌شود.
const LOCAL_COLLECTION_IMAGES = {
  "https://c316178.parspack.net/media/collections/photo27704557471.jpg":
    "/images/collections/collection-3.webp",
  "https://c316178.parspack.net/media/collections/photo26108460832.jpg":
    "/images/collections/collection-1.webp",
  "https://c316178.parspack.net/media/collections/Screenshot_20260802_171926_ChatGPT.jpg":
    "/images/collections/collection-6.webp",
  "https://c316178.parspack.net/media/collections/IMG_2650.png":
    "/images/collections/collection-7.webp",
};

const Collections = () => {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchCollections = async () => {
      try {
        const data = await fetchJson(`${API_URL}api/store/collections/`);
        if (Array.isArray(data) && isMounted) {
          const parentCollections = data.filter(
            (collection) =>
              collection.parent === null &&
              collection.id !== 4 &&
              collection.title?.trim() !== "کیف و کفش"
          );
          setCollections(
            parentCollections.map((collection) => ({
              ...collection,
              image:
                LOCAL_COLLECTION_IMAGES[collection.image] || collection.image,
            }))
          );
        }
      } catch {
        if (isMounted) setError("مشکل در دریافت اطلاعات");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCollections();

    return () => {
      isMounted = false;
    };
  }, []);

  if (error) {
    return <div className={styles.error}>خطا: {error}</div>;
  }

  return (
    <section
      className={styles.collections}
      aria-labelledby="collections-title"
    >
      <header className={styles.header}>
        <span className={styles.kicker}>
          <FiGrid aria-hidden="true" />
          گروه‌های خرید
        </span>
        <h2 id="collections-title" className={styles.sectionTitle}>
          دسته‌بندی محصولات
        </h2>
        <p className={styles.subtitle}>
          از پوشاک نوجوان و بزرگسال تا لباس مجلسی، عبادات و ست مادر و کودک را
          سریع‌تر پیدا کنید.
        </p>
      </header>

      <div className={styles.cardsContainer}>
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <CollectionCardSkeleton key={i} />
          ))
        ) : collections.length === 0 ? (
          <div className={styles.empty}>هیچ کالکشنی یافت نشد.</div>
        ) : (
          collections.map((collection, index) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              priority={index === 0}
            />
          ))
        )}
      </div>
    </section>
  );
};

export default Collections;
