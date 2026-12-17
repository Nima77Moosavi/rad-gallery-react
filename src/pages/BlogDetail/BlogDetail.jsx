// BlogDetail.jsx
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../../config";
import { getLocalArticle } from "../../data/articles";
import {
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  stripHtml,
  truncateText,
  useSeo,
} from "../../utils/seo";
import styles from "./BlogDetail.module.css";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";

const DEFAULT_SAFE_DESCRIPTION =
  "مقالات راد گالری درباره پوشاک، حجاب، مد و انتخاب لباس مناسب برای نوجوانان، بزرگسالان و کودکان.";

const BlogDetail = () => {
  const { id } = useParams();
  const localArticle = getLocalArticle(id);

  const [post, setPost] = useState(localArticle || null);
  const [loading, setLoading] = useState(!localArticle);
  const [error, setError] = useState(null);

  useEffect(() => {
    // مقالات ثابت سایت بدون نیاز به سرور نمایش داده می‌شوند
    if (localArticle) {
      setPost(localArticle);
      setLoading(false);
      setError(null);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    axios
      .get(`${API_URL}api/blog/posts/${id}/`)
      .then((response) => {
        if (!isMounted) return;
        setPost(response.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching post:", err);
        if (!isMounted) return;
        setError("خطا در بارگذاری مطلب");
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id, localArticle]);

  const image = post?.images?.[0]?.image || post?.coverImage || null;
  const isHtml =
    post?.isHtml ?? /<[a-z][\s\S]*>/i.test(String(post?.content || ""));
  const plainContent = post ? stripHtml(post.content) : "";
  const description = post
    ? truncateText(post.excerpt || plainContent, 160)
    : "";
  const postUrl = post ? `${SITE_URL}/blog/${post.id}` : `${SITE_URL}/blog`;
  const wordCount = plainContent ? plainContent.split(/\s+/).length : 0;

  useSeo(
    post
      ? {
          title: post.title,
          description,
          path: `/blog/${post.id}`,
          image,
          type: "article",
          keywords: post.keywords,
          publishedAt: post.publishedAt,
          modifiedAt: post.updatedAt || post.publishedAt,
          section: post.category,
          jsonLd: {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Article",
                "@id": `${postUrl}#article`,
                headline: post.title,
                description,
                image: [absoluteUrl(image)],
                datePublished: post.publishedAt,
                dateModified: post.updatedAt || post.publishedAt,
                inLanguage: "fa-IR",
                articleSection: post.category,
                keywords: post.keywords?.join(", "),
                wordCount: wordCount || undefined,
                isAccessibleForFree: true,
                author: {
                  "@type": "Organization",
                  name: SITE_NAME,
                  url: SITE_URL,
                },
                publisher: {
                  "@type": "Organization",
                  name: SITE_NAME,
                  url: SITE_URL,
                  logo: {
                    "@type": "ImageObject",
                    url: `${SITE_URL}/images/logo.png`,
                  },
                },
                mainEntityOfPage: {
                  "@type": "WebPage",
                  "@id": postUrl,
                },
              },
              {
                "@type": "BreadcrumbList",
                "@id": `${postUrl}#breadcrumb`,
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "خانه",
                    item: `${SITE_URL}/`,
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "مقالات",
                    item: `${SITE_URL}/blog`,
                  },
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: post.title,
                    item: postUrl,
                  },
                ],
              },
              ...(post.faq?.length
                ? [
                    {
                      "@type": "FAQPage",
                      "@id": `${postUrl}#faq`,
                      mainEntity: post.faq.map((item) => ({
                        "@type": "Question",
                        name: item.question,
                        acceptedAnswer: {
                          "@type": "Answer",
                          text: item.answer,
                        },
                      })),
                    },
                  ]
                : []),
            ],
          },
        }
      : { title: "مقاله یافت نشد", description: DEFAULT_SAFE_DESCRIPTION, path: "/blog" }
  );

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles.postDetailContainer}>در حال بارگذاری...</div>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div className={styles.postDetailContainer}>
          <p>{error}</p>
          <Link to="/blog" className={styles.backLink}>
            بازگشت به مقالات
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  if (!post) {
    return (
      <>
        <Header />
        <div className={styles.postDetailContainer}>
          <p>مطلبی یافت نشد!</p>
          <Link to="/blog" className={styles.backLink}>
            بازگشت به مقالات
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles.pageWrapper}>
        <article
          className={styles.postDetailContainer}
          aria-labelledby="article-title"
        >
          <nav className={styles.breadcrumb} aria-label="مسیر صفحه">
            <Link to="/">خانه</Link>
            <span aria-hidden="true">/</span>
            <Link to="/blog">مقالات</Link>
            <span aria-hidden="true">/</span>
            <span className={styles.breadcrumbCurrent} aria-current="page">
              {post.title}
            </span>
          </nav>

          <header className={styles.articleHeader}>
            <div className={styles.headerTop}>
              {post.category && (
                <span className={styles.category}>{post.category}</span>
              )}
              <div className={styles.postMeta}>
                {post.date && <span>{post.date}</span>}
                {post.readingTime && <span>{post.readingTime}</span>}
              </div>
            </div>

            <h1 id="article-title" className={styles.postTitle}>
              {post.title}
            </h1>

            {post.excerpt && <p className={styles.lead}>{post.excerpt}</p>}
          </header>

          {image && (
            <figure className={styles.heroFigure}>
              <img src={image} alt={post.title} className={styles.postImage} />
            </figure>
          )}

          {isHtml ? (
            <div
              className={styles.postContent}
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
          ) : (
            <div className={`${styles.postContent} ${styles.plainContent}`}>
              {post.content}
            </div>
          )}

          <aside className={styles.articleCta} aria-label="پیشنهادهای راد گالری">
            <h2>
              {post.cta?.title || "لباس مناسب نوجوان را در راد گالری پیدا کنید"}
            </h2>
            <p>
              {post.cta?.text ||
                "مجموعه نوجوان راد گالری شامل لباس‌های پوشیده، راحت و باکیفیت برای دختران نوجوان است. برای دیدن سایر محصولات هم می‌توانید به فروشگاه سر بزنید."}
            </p>
            <div className={styles.ctaLinks}>
              {(post.cta?.links || [
                { label: "مجموعه نوجوان", to: "/nojavan" },
                { label: "فروشگاه", to: "/shop", secondary: true },
                { label: "همه مجموعه‌ها", to: "/collections", secondary: true },
              ]).map((link) => (
                <Link
                  key={`${link.to}-${link.label}`}
                  to={link.to}
                  className={link.secondary ? styles.secondaryLink : undefined}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </aside>

          <footer className={styles.articleFooter}>
            <Link to="/blog">→ بازگشت به همه مقالات</Link>
          </footer>
        </article>
      </div>
      <Footer />
    </>
  );
};

export default BlogDetail;
