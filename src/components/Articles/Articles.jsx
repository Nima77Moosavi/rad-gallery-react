import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  MdAutoAwesome,
  MdOutlineCalendarMonth,
  MdOutlineTimer,
} from "react-icons/md";
import { FiArrowLeft } from "react-icons/fi";
import LazyImage from "../LazyImage/LazyImage";
import styles from "./Articles.module.css";
import { localArticleSummaries } from "../../data/articleSummaries";

const INDEX_LABELS = ["01", "02", "03", "04", "05"];

const Articles = () => {
  const articles = useMemo(
    () =>
      [...localArticleSummaries]
        .sort(
          (a, b) =>
            new Date(b.publishedAt || 0).getTime() -
            new Date(a.publishedAt || 0).getTime()
        )
        .slice(0, 3),
    []
  );

  if (!articles.length) return null;

  const [featured, ...rest] = articles;
  const featuredImage = featured.images?.[0]?.image;
  const featuredLink = `/blog/${featured.id}`;

  return (
    <section className={styles.section} aria-labelledby="articles-title">
      <span
        className={`${styles.blob} ${styles.blobGreen}`}
        aria-hidden="true"
      />
      <span
        className={`${styles.blob} ${styles.blobPeach}`}
        aria-hidden="true"
      />
      <span
        className={`${styles.blob} ${styles.blobGold}`}
        aria-hidden="true"
      />

      <div className={styles.inner}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <span className={styles.kicker}>
              <MdAutoAwesome aria-hidden="true" />
              مجله راد گالری
            </span>
            <h2 id="articles-title" className={styles.title}>
              خواندنی‌های <span>این هفته</span>
            </h2>
            <p className={styles.subtitle}>
              راهنمای انتخاب لباس، جنس پارچه‌ها و ایده‌های استایل
            </p>
          </div>

          <Link to="/blog" className={styles.allLink}>
            مشاهده همه مقالات
            <span className={styles.allLinkIcon} aria-hidden="true">
              <FiArrowLeft />
            </span>
          </Link>
        </header>

        <div className={styles.layout}>
          <article className={styles.feature}>
            <Link to={featuredLink} className={styles.featureMedia}>
              {featuredImage && (
                <LazyImage
                  src={featuredImage}
                  alt={featured.title}
                  className={styles.featureImage}
                  width="720"
                  height="450"
                  rootMargin="120px 0px"
                />
              )}
              <span className={styles.featureBadge}>
                <MdAutoAwesome aria-hidden="true" />
                مقاله ویژه
              </span>
              {featured.category && (
                <span className={styles.featureTag}>
                  {featured.category}
                </span>
              )}
            </Link>

            <div className={styles.featureBody}>
              <div className={styles.meta}>
                {featured.date && (
                  <span className={styles.metaItem}>
                    <MdOutlineCalendarMonth aria-hidden="true" />
                    {featured.date}
                  </span>
                )}
                {featured.readingTime && (
                  <span className={styles.metaItem}>
                    <MdOutlineTimer aria-hidden="true" />
                    {featured.readingTime}
                  </span>
                )}
              </div>

              <h3 className={styles.featureTitle}>
                <Link to={featuredLink}>{featured.title}</Link>
              </h3>

              <p className={styles.featureExcerpt}>{featured.excerpt}</p>

              <Link to={featuredLink} className={styles.featureRead}>
                مطالعه کامل مقاله
                <FiArrowLeft aria-hidden="true" />
              </Link>
            </div>
          </article>

          <div className={styles.list}>
            {rest.map((article, index) => {
              const image = article.images?.[0]?.image;
              const articleLink = `/blog/${article.id}`;
              const toneClass =
                index % 2 === 0 ? styles.itemGreen : styles.itemPeach;

              return (
                <article
                  key={article.id}
                  className={`${styles.item} ${toneClass}`}
                >
                  <Link
                    to={articleLink}
                    className={styles.itemThumb}
                    aria-label={article.title}
                  >
                    {image && (
                      <LazyImage
                        src={image}
                        alt={article.title}
                        width="500"
                        height="313"
                        rootMargin="120px 0px"
                      />
                    )}
                  </Link>

                  <div className={styles.itemBody}>
                    <div className={styles.itemTop}>
                      <span className={styles.itemIndex} aria-hidden="true">
                        {INDEX_LABELS[index] || index + 1}
                      </span>
                      {article.category && (
                        <span className={styles.itemCategory}>
                          {article.category}
                        </span>
                      )}
                      {article.date && (
                        <span className={styles.itemDate}>
                          {article.date}
                        </span>
                      )}
                    </div>

                    <h3 className={styles.itemTitle}>
                      <Link to={articleLink}>{article.title}</Link>
                    </h3>

                    <p className={styles.itemExcerpt}>{article.excerpt}</p>

                    <Link to={articleLink} className={styles.itemRead}>
                      خواندن مقاله
                      <FiArrowLeft aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Articles;
