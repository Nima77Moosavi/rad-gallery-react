import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./Collections.module.css";
import CollectionCard from "../CollectionCard/CollectionCard";
import CollectionCardSkeleton from "../CollectionCard/CollectionCard.Skeleton.jsx";
import { API_URL } from "../../config";

const Collections = () => {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCollections = async () => {
      try {
        const response = await fetch(
          `${API_URL}api/store/collections/`
        );
        if (!response.ok) {
          throw new Error("مشکل در دریافت اطلاعات");
        }
        const data = await response.json();
        if (Array.isArray(data)) {
          const parentCollections = data.filter(
            (collection) => collection.parent === null
          );
          setCollections(parentCollections);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchCollections();
  }, []);

  if (error) {
    return <div className={styles.error}>خطا: {error}</div>;
  }

  return (
    <div className={styles.collections}>
      <h2 className={styles.sectionTitle}>دسته‌بندی محصولات</h2>
      <div className={styles.cardsContainer}>
        {loading ? (
          Array.from({ length: 9 }).map((_, i) => (
            <CollectionCardSkeleton key={i} />
          ))
        ) : collections.length === 0 ? (
          <div className={styles.empty}>هیچ کالکشنی یافت نشد.</div>
        ) : (
          collections.map((collection) => (
            <CollectionCard 
              key={collection.id} 
              collection={collection}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default Collections;
