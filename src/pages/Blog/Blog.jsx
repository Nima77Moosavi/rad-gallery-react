// Blog.jsx
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import styles from "./Blog.module.css";
import axios from "axios";
import { API_URL } from "../../config";
import { localArticles } from "../../data/articles";
import { SITE_NAME, SITE_URL, absoluteUrl, useSeo } from "../../utils/seo";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";

// متن ساده برای کارت مقاله (حذف تگ‌های HTML)
const getExcerpt = (post) => {
  if (post.excerpt) return post.excerpt;
  return String(post.content || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const getPostLink = (post) => post.id;

const getPostImage = (post) => post.images?.[0]?.image || post.coverImage || null;

const BLOG_DESCRIPTION =
  "مقالات راد گالری درباره ست کردن مانتو و شلوار، راهنمای انتخاب سایز لباس زنانه، جنس پارچه، مد و حجاب و انتخاب پوشاک مناسب بزرگسالان و کودکان.";

const BLOG_KEYWORDS = [
  "مقالات پوشاک",
  "ست کردن مانتو و شلوار",
  "استایل زمستانی زنانه",
  "راهنمای انتخاب سایز لباس زنانه",
  "سایز مانتو",
  "جنس پارچه",
  "لباس نوجوان دختر",
  "حجاب",
  "مد و پوشش",
  "راهنمای خرید لباس",
];

const Blog = () => {
  const [posts, setPosts] = useState(localArticles);
  const [loading, setLoading] = useState(true);

  // مقالات ثابت سایت همیشه نمایش داده می‌شوند و مقالات سرور هم به آن‌ها اضافه می‌شوند
  useEffect(() => {
    let isMounted = true;

    axios
      .get(`${API_URL}api/blog/posts/`)
      .then((response) => {
        if (!isMounted) return;
        const remotePosts = Array.isArray(response.data)
          ? response.data
          : response.data?.results || [];
        setPosts([...localArticles, ...remotePosts]);
      })
      .catch((err) => {
        // در صورت خطای سرور، مقالات ثابت سایت همچنان نمایش داده می‌شوند
        console.error(err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const sortedPosts = [...posts].sort((a, b) => {
    const dateA = new Date(a.publishedAt || a.created_at || 0).getTime();
    const dateB = new Date(b.publishedAt || b.created_at || 0).getTime();
    return dateB - dateA;
  });
  const topPosts = sortedPosts.slice(0, 3);
  const otherPosts = sortedPosts.slice(3);

  useSeo({
    title: "مقالات",
    description: BLOG_DESCRIPTION,
    path: "/blog",
    image: getPostImage(posts[0]),
    keywords: BLOG_KEYWORDS,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: "مقالات راد گالری",
      description: BLOG_DESCRIPTION,
      url: `${SITE_URL}/blog`,
      inLanguage: "fa-IR",
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/images/logo.png`,
        },
      },
      blogPost: posts.map((post) => ({
        "@type": "BlogPosting",
        headline: post.title,
        url: `${SITE_URL}/blog/${post.id}`,
        image: absoluteUrl(getPostImage(post)),
        datePublished: post.publishedAt || undefined,
        dateModified: post.updatedAt || post.publishedAt || undefined,
        articleSection: post.category || undefined,
      })),
    },
  });

  return (
    <>
      <Header />
      <div className={styles.blogContainer}>
        <h1 className={styles.title}>مقالات</h1>

        {loading && posts.length === 0 && (
          <p className={styles.loading}>در حال بارگذاری...</p>
        )}

        {!loading && posts.length === 0 && (
          <p className={styles.loading}>هنوز مقاله‌ای منتشر نشده است.</p>
        )}

        {/* مقالات منتخب */}
        {topPosts.length > 0 && (
          <div className={styles.topPosts}>
            {topPosts.map((post) => (
              <Link
                key={getPostLink(post)}
                to={`/blog/${getPostLink(post)}`}
                className={styles.topPostLink}
              >
                <div className={styles.topPost}>
                  {getPostImage(post) && (
                    <img
                      src={getPostImage(post)}
                      alt={post.title}
                      className={styles.postImage}
                    />
                  )}
                  {post.category && (
                    <span className={styles.category}>{post.category}</span>
                  )}
                  <h2 className={styles.postTitle}>{post.title}</h2>
                  <p className={styles.postContent}>{getExcerpt(post)}</p>
                  {(post.date || post.readingTime) && (
                    <div className={styles.postMeta}>
                      {post.date && <span>{post.date}</span>}
                      {post.readingTime && <span>{post.readingTime}</span>}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* سایر مقالات */}
        {otherPosts.length > 0 && (
          <div className={styles.posts}>
            {otherPosts.map((post) => (
              <Link
                key={getPostLink(post)}
                to={`/blog/${getPostLink(post)}`}
                className={styles.postLink}
              >
                <div className={styles.post}>
                  {getPostImage(post) && (
                    <img
                      src={getPostImage(post)}
                      alt={post.title}
                      className={styles.postSideImage}
                    />
                  )}
                  <div className={styles.postText}>
                    {post.category && (
                      <span className={styles.category}>{post.category}</span>
                    )}
                    <h2 className={styles.postTitle}>{post.title}</h2>
                    <p className={styles.postContent}>{getExcerpt(post)}</p>
                    {(post.date || post.readingTime) && (
                      <div className={styles.postMeta}>
                        {post.date && <span>{post.date}</span>}
                        {post.readingTime && <span>{post.readingTime}</span>}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </>
  );
};

export default Blog;
