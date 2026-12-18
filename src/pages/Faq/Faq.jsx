import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiMinus,
  FiPhone,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import styles from "./Faq.module.css";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import { FAQS, FAQ_CATEGORIES } from "../../data/faqs";
import { SITE_NAME, SITE_URL, useSeo } from "../../utils/seo";

const QUICK_SEARCHES = ["هزینه ارسال", "کوتاهی", "مرجوعی", "سایز", "پارچه"];

const FAQ_TITLE = "سوالات متداول خرید، ارسال، سایز و مرجوعی";
const FAQ_DESCRIPTION =
  "پاسخ سریع به سوالات متداول راد گالری درباره ثبت سفارش، پرداخت آنلاین، هزینه و زمان ارسال، انتخاب سایز و کوتاهی لباس، مرجوعی و تعویض کالا و شناخت جنس پارچه.";
const FAQ_KEYWORDS = [
  "سوالات متداول",
  "راهنمای خرید پوشاک",
  "هزینه ارسال",
  "مرجوعی کالا",
  "تعویض سایز",
  "کوتاهی لباس",
  "جنس پارچه",
  "راد گالری",
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": `${SITE_URL}/faq#faq`,
  url: `${SITE_URL}/faq`,
  name: `سوالات متداول ${SITE_NAME}`,
  description: FAQ_DESCRIPTION,
  inLanguage: "fa-IR",
  mainEntity: FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
};

const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200f\u200e]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const toPersianNumber = (value) =>
  Number(value).toLocaleString("fa-IR");

const Faq = () => {
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(FAQS[0]?.id || null);
  const resultsRef = useRef(null);

  useSeo({
    title: FAQ_TITLE,
    description: FAQ_DESCRIPTION,
    path: "/faq",
    image: "/images/articles/fabric-types-guide.webp",
    keywords: FAQ_KEYWORDS,
    jsonLd: FAQ_JSON_LD,
  });

  const filteredFaqs = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    const queryTokens = normalizedQuery ? normalizedQuery.split(" ") : [];

    return FAQS.filter((faq) => {
      if (activeCategory !== "all" && faq.category !== activeCategory) {
        return false;
      }
      if (!queryTokens.length) return true;

      const categoryTitle =
        FAQ_CATEGORIES.find((cat) => cat.id === faq.category)?.title || "";
      const haystack = normalizeText(
        `${faq.question} ${faq.answer} ${categoryTitle}`
      );

      return queryTokens.every((token) => haystack.includes(token));
    });
  }, [activeCategory, query]);

  const groupedFaqs = useMemo(
    () =>
      FAQ_CATEGORIES.map((category) => ({
        ...category,
        items: filteredFaqs.filter((faq) => faq.category === category.id),
      })).filter((group) => group.items.length > 0),
    [filteredFaqs]
  );

  const categoryCounts = useMemo(() => {
    const counts = { all: FAQS.length };
    FAQ_CATEGORIES.forEach((category) => {
      counts[category.id] = FAQS.filter(
        (faq) => faq.category === category.id
      ).length;
    });
    return counts;
  }, []);

  const hasActiveFilters = activeCategory !== "all" || query.trim() !== "";

  const scrollToResults = () => {
    window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setOpenId(filteredFaqs[0]?.id || null);
    scrollToResults();
  };

  const handleQuickSearch = (term) => {
    setQuery(term);
    setActiveCategory("all");
    scrollToResults();
  };

  const clearFilters = () => {
    setQuery("");
    setActiveCategory("all");
  };

  const renderLink = (link, index) => {
    const isExternal = /^https?:\/\//i.test(link.href || "");

    if (link.to) {
      return (
        <Link key={`${link.to}-${index}`} to={link.to} className={styles.answerLink}>
          {link.label}
          <FiArrowLeft aria-hidden="true" />
        </Link>
      );
    }

    return (
      <a
        key={`${link.href}-${index}`}
        href={link.href}
        className={styles.answerLink}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
      >
        {link.label}
        <FiArrowLeft aria-hidden="true" />
      </a>
    );
  };

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <h1 className={styles.title}>سوالات متداول</h1>

        <section className={styles.searchSection} aria-label="جستجو در سوالات متداول">
          <form className={styles.searchForm} role="search" onSubmit={handleSearchSubmit}>
            <label htmlFor="faq-search" className={styles.srOnly}>
              جستجو در سوالات متداول
            </label>
            <FiSearch className={styles.searchIcon} aria-hidden="true" />
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جستجو در سوالات متداول..."
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                className={styles.clearSearch}
                onClick={() => setQuery("")}
                aria-label="پاک کردن جستجو"
              >
                <FiX aria-hidden="true" />
              </button>
            )}
            <button type="submit" className={styles.searchButton}>
              جستجو
            </button>
          </form>

          <div className={styles.quickSearches}>
            <span>جستجوهای پرتکرار:</span>
            {QUICK_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleQuickSearch(term)}
                className={styles.quickChip}
              >
                {term}
              </button>
            ))}
          </div>
        </section>

        <div ref={resultsRef} className={styles.resultsAnchor} aria-hidden="true" />

        <section className={styles.faqSection} aria-label="لیست سوالات متداول">
          <div className={styles.toolbar}>
            <div
              className={styles.filters}
              role="group"
              aria-label="فیلتر دسته‌بندی سوالات"
            >
              <button
                type="button"
                className={`${styles.filterChip} ${
                  activeCategory === "all" ? styles.filterChipActive : ""
                }`}
                onClick={() => setActiveCategory("all")}
                aria-pressed={activeCategory === "all"}
              >
                همه سوالات
                <span className={styles.filterCount}>
                  {toPersianNumber(categoryCounts.all)}
                </span>
              </button>

              {FAQ_CATEGORIES.map((category) => {
                const isActive = activeCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    className={`${styles.filterChip} ${
                      isActive ? styles.filterChipActive : ""
                    }`}
                    onClick={() => setActiveCategory(category.id)}
                    aria-pressed={isActive}
                  >
                    {category.title}
                    <span className={styles.filterCount}>
                      {toPersianNumber(categoryCounts[category.id])}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className={styles.resultCount} aria-live="polite">
              {toPersianNumber(filteredFaqs.length)} پاسخ
            </span>
          </div>

          {query.trim() && (
            <div className={styles.searchSummary} role="status">
              <span>
                نتایج جستجو برای <strong>«{query.trim()}»</strong>
              </span>
              <b>{toPersianNumber(filteredFaqs.length)} پاسخ</b>
              <button
                type="button"
                onClick={() => setQuery("")}
                className={styles.searchSummaryClear}
              >
                <FiX aria-hidden="true" />
                پاک کردن
              </button>
            </div>
          )}

          {groupedFaqs.length > 0 ? (
            <div className={styles.groups}>
              {groupedFaqs.map((group) => (
                <section
                  key={group.id}
                  className={styles.group}
                  aria-labelledby={`faq-group-${group.id}`}
                >
                  <div className={styles.groupHead}>
                    <h2 id={`faq-group-${group.id}`} className={styles.groupTitle}>
                      {group.title}
                    </h2>
                    <span className={styles.groupCount}>
                      {toPersianNumber(group.items.length)} سوال
                    </span>
                  </div>

                  <div className={styles.faqList}>
                    {group.items.map((faq) => {
                      const isOpen = openId === faq.id;
                      const answerId = `faq-answer-${faq.id}`;

                      return (
                        <article
                          key={faq.id}
                          id={faq.id}
                          className={`${styles.faqItem} ${
                            isOpen ? styles.faqItemOpen : ""
                          }`}
                        >
                          <h3 className={styles.questionHeading}>
                            <button
                              type="button"
                              className={styles.questionButton}
                              aria-expanded={isOpen}
                              aria-controls={answerId}
                              onClick={() => setOpenId(isOpen ? null : faq.id)}
                            >
                              <span className={styles.questionText}>
                                {faq.question}
                              </span>
                              <span className={styles.toggleIcon} aria-hidden="true">
                                {isOpen ? <FiMinus /> : <FiPlus />}
                              </span>
                            </button>
                          </h3>

                          <div
                            id={answerId}
                            className={styles.answerWrap}
                            hidden={!isOpen}
                          >
                            <div className={styles.answerBody}>
                              <p>{faq.answer}</p>
                              {faq.links?.length > 0 && (
                                <div className={styles.answerLinks}>
                                  {faq.links.map(renderLink)}
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <FiSearch className={styles.emptyIcon} aria-hidden="true" />
              <h2>پاسخی برای این جستجو پیدا نشد</h2>
              <p>
                عبارت دیگری را امتحان کنید یا مستقیم با پشتیبانی راد گالری
                گفت‌وگو کنید تا راهنمایی‌تان کنیم.
              </p>
              <div className={styles.emptyActions}>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className={styles.emptyClear}
                    onClick={clearFilters}
                  >
                    <FiRefreshCw aria-hidden="true" />
                    نمایش همه سوالات
                  </button>
                )}
                <a
                  href="https://wa.me/989174189802"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.emptyContact}
                >
                  <FaWhatsapp aria-hidden="true" />
                  پرسش از پشتیبانی
                </a>
              </div>
            </div>
          )}
        </section>

        <section className={styles.support} aria-label="پشتیبانی راد گالری">
          <div className={styles.supportText}>
            <h2>جواب سوالت را پیدا نکردی؟</h2>
            <p>
              کارشناسان ما برای راهنمایی انتخاب سایز، جنس پارچه، پیگیری سفارش و
              مرجوعی در کنارت هستند.
            </p>
          </div>

          <div className={styles.supportActions}>
            <a href="tel:+989174189802" className={styles.supportCall}>
              <FiPhone aria-hidden="true" />
              ۰۹۱۷۴۱۸۹۸۰۲
            </a>
            <a
              href="https://wa.me/989174189802"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.supportWhatsapp}
            >
              <FaWhatsapp aria-hidden="true" />
              گفت‌وگو در واتساپ
            </a>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Faq;
