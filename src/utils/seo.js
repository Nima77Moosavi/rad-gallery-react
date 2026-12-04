import { useEffect } from "react";

export const SITE_URL = "https://rad-gallery-isf.ir";
export const SITE_NAME = "راد گالری";
export const DEFAULT_TITLE = "راد گالری | پوشاک نوجوان، بزرگسال و کودک";
export const DEFAULT_DESCRIPTION =
  "فروشگاه پوشاک راد گالری؛ لباس نوجوان دختر و پسر، بزرگسال، مادر و کودک، کیف و کفش و اکسسوری با ارسال به سراسر ایران.";

// تبدیل مسیرهای نسبی به آدرس کامل برای تگ‌های Open Graph و Schema
export const absoluteUrl = (url) => {
  if (!url) return `${SITE_URL}/images/logo.png`;
  if (/^https?:\/\//i.test(url)) return url;
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

// حذف تگ‌های HTML برای ساخت توضیحات متا
export const stripHtml = (html) =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&zwnj;/gi, "")
    .replace(/\s+/g, " ")
    .trim();

export const truncateText = (text, maxLength = 160) => {
  const value = String(text || "").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1).trimEnd()}…`;
};

// مدیریت تگ‌های SEO صفحه (title، description، canonical، Open Graph و JSON-LD)
export const useSeo = ({
  title,
  description,
  path = "/",
  image,
  type = "website",
  keywords,
  publishedAt,
  modifiedAt,
  section,
  jsonLd,
} = {}) => {
  const fullTitle =
    !title || title.includes(SITE_NAME) ? title || DEFAULT_TITLE : `${title} | ${SITE_NAME}`;
  const metaDescription = truncateText(description || DEFAULT_DESCRIPTION, 160);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const imageUrl = absoluteUrl(image);
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const previousTitle = document.title;
    document.title = fullTitle;

    const metaRecords = [];

    const setMeta = (attribute, key, content) => {
      if (content === undefined || content === null || content === "") return;

      let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
      let previousContent = null;
      const isNew = !element;

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      } else {
        previousContent = element.getAttribute("content");
      }

      element.setAttribute("content", content);
      metaRecords.push({ element, previousContent, isNew });
    };

    setMeta("name", "description", metaDescription);
    setMeta("name", "robots", "index, follow");
    if (keywords?.length) setMeta("name", "keywords", keywords.join(", "));

    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:locale", "fa_IR");
    setMeta("property", "og:type", type);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", metaDescription);
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:image", imageUrl);
    setMeta("property", "og:image:alt", fullTitle);

    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", metaDescription);
    setMeta("name", "twitter:image", imageUrl);

    if (type === "article") {
      setMeta("property", "article:published_time", publishedAt);
      setMeta("property", "article:modified_time", modifiedAt || publishedAt);
      setMeta("property", "article:section", section);
    }

    // لینک canonical
    let canonical = document.head.querySelector('link[rel="canonical"]');
    const canonicalPrevious = canonical?.getAttribute("href") || null;
    const canonicalIsNew = !canonical;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", canonicalUrl);

    // داده ساختاریافته JSON-LD
    let jsonLdScript = null;
    if (jsonLdString) {
      document.head
        .querySelectorAll('script[data-seo="jsonld"]')
        .forEach((script) => script.remove());

      jsonLdScript = document.createElement("script");
      jsonLdScript.type = "application/ld+json";
      jsonLdScript.setAttribute("data-seo", "jsonld");
      jsonLdScript.textContent = jsonLdString;
      document.head.appendChild(jsonLdScript);
    }

    return () => {
      metaRecords.forEach(({ element, previousContent, isNew }) => {
        if (isNew) {
          element.remove();
        } else if (previousContent === null) {
          element.removeAttribute("content");
        } else {
          element.setAttribute("content", previousContent);
        }
      });

      if (canonical) {
        if (canonicalIsNew) {
          canonical.remove();
        } else if (canonicalPrevious === null) {
          canonical.removeAttribute("href");
        } else {
          canonical.setAttribute("href", canonicalPrevious);
        }
      }

      jsonLdScript?.remove();
      document.title = previousTitle || DEFAULT_TITLE;
    };
  }, [
    fullTitle,
    metaDescription,
    canonicalUrl,
    imageUrl,
    type,
    keywords,
    publishedAt,
    modifiedAt,
    section,
    jsonLdString,
  ]);
};
