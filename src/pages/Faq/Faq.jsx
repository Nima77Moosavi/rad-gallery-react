import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiBookOpen,
  FiChevronDown,
  FiCreditCard,
  FiGift,
  FiGrid,
  FiHeadphones,
  FiHelpCircle,
  FiMessageCircle,
  FiMinus,
  FiPackage,
  FiPhone,
  FiPlus,
  FiRefreshCw,
  FiScissors,
  FiSearch,
  FiShield,
  FiShoppingBag,
  FiTruck,
  FiX,
} from "react-icons/fi";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import styles from "./Faq.module.css";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import { FAQS, FAQ_CATEGORIES } from "../../data/faqs";
import { SITE_NAME, SITE_URL, useSeo } from "../../utils/seo";

const CATEGORY_ICONS = {
  order: FiCreditCard,
  shipping: FiTruck,
  sizing: FiScissors,
  returns: FiRefreshCw,
  products: FiShoppingBag,
};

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
  "@graph": [
    {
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
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${SITE_URL}/faq#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "صفحه اصلی",
          item: `${SITE_URL}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "سوالات متداول",
          item: `${SITE_URL}/faq`,
        },
      ],
    },
  ],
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
    const className = styles.answerLink;

    if (link.to) {
      return (
        <Link key={`${link.to}-${index}`} to={link.to} className={className}>
          {link.label}
          <FiArrowLeft aria-hidden="true" />
        </Link>
      );
    }

    return (
      <a
        key={`${link.href}-${index}`}
        href={link.href}
        className={className}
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

      <section className={styles.hero} aria-labelledby="faq-page-title">
        <span className={`${styles.heroBlob} ${styles.heroBlobGreen}`} aria-hidden="true" />
        <span className={`${styles.heroBlob} ${styles.heroBlobPeach}`} aria-hidden="true" />
        <span className={styles.heroWatermark} aria-hidden="true">
          ؟
        </span>

        <div className={styles.heroInner}>
          <nav className={styles.breadcrumb} aria-label="مسیر صفحه">
            <ol>
              <li>
                <Link to="/">صفحه اصلی</Link>
              </li>
              <li aria-hidden="true" className={styles.breadcrumbSep}>
                /
              </li>
              <li aria-current="page">سوالات متداول</li>
            </ol>
          </nav>

          <div className={styles.heroGrid}>
            <div className={styles.heroText}>
              <span className={styles.kicker}>
                <FiHelpCircle aria-hidden="true" />
                راهنمای خرید راد گالری
              </span>

              <h1 id="faq-page-title" className={styles.title}>
                سوالات متداول
                <span>پاسخ‌های کوتاه و کاربردی</span>
              </h1>

              <p className={styles.lead}>
                هر چیزی که برای یک خرید مطمئن و راحت باید بدانید؛ از ثبت سفارش
                و هزینه ارسال تا انتخاب سایز، کوتاهی لباس، مرجوعی کالا و شناخت
                جنس پارچه.
              </p>

              <form
                className={styles.searchForm}
                role="search"
                onSubmit={handleSearchSubmit}
              >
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

              {query.trim() && (
                <button
                  type="button"
                  className={styles.heroSearchHint}
                  onClick={scrollToResults}
                >
                  <FiSearch aria-hidden="true" />
                  <span>
                    {filteredFaqs.length > 0
                      ? `${toPersianNumber(filteredFaqs.length)} پاسخ برای «${query.trim()}» پیدا شد`
                      : `پاسخی برای «${query.trim()}» پیدا نشد`}
                  </span>
                  <b>مشاهده نتایج</b>
                  <FiArrowLeft aria-hidden="true" />
                </button>
              )}
            </div>

            <aside className={styles.heroCard} aria-label="مزیت‌های خرید از راد گالری">
              <div className={styles.heroCardHead}>
                <span className={styles.heroCardBadge}>راهنمای سریع</span>
                <span className={styles.heroCardMark} aria-hidden="true">
                  ؟
                </span>
              </div>

              <ul className={styles.heroPoints}>
                <li>
                  <span className={`${styles.pointIcon} ${styles.pointGreen}`}>
                    <FiTruck aria-hidden="true" />
                  </span>
                  <div>
                    <strong>ارسال به سراسر ایران</strong>
                    <small>تحویل درب منزل در تمام شهرها</small>
                  </div>
                </li>
                <li>
                  <span className={`${styles.pointIcon} ${styles.pointPeach}`}>
                    <FiShield aria-hidden="true" />
                  </span>
                  <div>
                    <strong>ضمانت اصالت و مرجوعی</strong>
                    <small>خرید مطمئن با پشتیبانی واقعی</small>
                  </div>
                </li>
                <li>
                  <span className={`${styles.pointIcon} ${styles.pointGold}`}>
                    <FiHeadphones aria-hidden="true" />
                  </span>
                  <div>
                    <strong>مشاوره تلفنی و واتساپ</strong>
                    <small>راهنمایی سایز، پارچه و پیگیری سفارش</small>
                  </div>
                </li>
              </ul>

              <a href="tel:+989174189802" className={styles.heroCall}>
                <FiPhone aria-hidden="true" />
                <span>
                  <small>تماس مستقیم با پشتیبانی</small>
                  ۰۹۱۷۴۱۸۹۸۰۲
                </span>
              </a>
            </aside>
          </div>
        </div>
      </section>

      <main className={styles.main}>
        <div className={styles.contentGrid}>
          <div className={styles.faqColumn}>
            <div ref={resultsRef} className={styles.resultsAnchor} aria-hidden="true" />

            <div className={styles.columnHead}>
              <div>
                <span className={styles.sectionKicker}>پاسخ‌های پرتکرار</span>
                <h2 className={styles.sectionTitle}>
                  هر چیزی که قبل از خرید باید بدانید
                </h2>
              </div>
              <span className={styles.resultCount} aria-live="polite">
                {toPersianNumber(filteredFaqs.length)} پاسخ
              </span>
            </div>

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
                <FiGrid aria-hidden="true" />
                همه سوالات
                <span className={styles.filterCount}>
                  {toPersianNumber(categoryCounts.all)}
                </span>
              </button>

              {FAQ_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category.id] || FiHelpCircle;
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
                    <Icon aria-hidden="true" />
                    {category.title}
                    <span className={styles.filterCount}>
                      {toPersianNumber(categoryCounts[category.id])}
                    </span>
                  </button>
                );
              })}
            </div>

            {query.trim() && (
              <div className={styles.searchSummary} role="status">
                <FiSearch aria-hidden="true" />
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
                {groupedFaqs.map((group) => {
                  const GroupIcon = CATEGORY_ICONS[group.id] || FiHelpCircle;
                  return (
                    <section
                      key={group.id}
                      className={styles.group}
                      aria-labelledby={`faq-group-${group.id}`}
                    >
                      <div className={styles.groupHead}>
                        <span className={styles.groupIcon} aria-hidden="true">
                          <GroupIcon />
                        </span>
                        <h3 id={`faq-group-${group.id}`} className={styles.groupTitle}>
                          {group.title}
                        </h3>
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
                              <h4 className={styles.questionHeading}>
                                <button
                                  type="button"
                                  className={styles.questionButton}
                                  aria-expanded={isOpen}
                                  aria-controls={answerId}
                                  onClick={() =>
                                    setOpenId(isOpen ? null : faq.id)
                                  }
                                >
                                  <span
                                    className={styles.toggleIcon}
                                    aria-hidden="true"
                                  >
                                    {isOpen ? <FiMinus /> : <FiPlus />}
                                  </span>
                                  <span className={styles.questionText}>
                                    {faq.question}
                                  </span>
                                  <FiChevronDown
                                    className={styles.chevron}
                                    aria-hidden="true"
                                  />
                                </button>
                              </h4>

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
                  );
                })}
              </div>
            ) : (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon} aria-hidden="true">
                  <FiSearch />
                </span>
                <h3>پاسخی برای این جستجو پیدا نشد</h3>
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
          </div>

          <aside className={styles.sidebar} aria-label="راه‌های ارتباطی و دسترسی سریع">
            <div className={styles.supportCard}>
              <span className={styles.supportKicker}>
                <FiHeadphones aria-hidden="true" />
                پشتیبانی راد گالری
              </span>
              <h3>جواب سوالت را پیدا نکردی؟</h3>
              <p>
                کارشناسان ما برای راهنمایی انتخاب سایز، جنس پارچه، پیگیری سفارش
                و مرجوعی در کنارت هستند.
              </p>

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

              <div className={styles.supportSocials}>
                <a
                  href="https://instagram.com/rad_gallery_"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaInstagram aria-hidden="true" />
                  اینستاگرام
                </a>
                <a
                  href="https://eitaa.com/radgallery"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FiMessageCircle aria-hidden="true" />
                  ایتا
                </a>
              </div>
            </div>

            <div className={styles.articleCard}>
              <Link
                to="/blog/fabric-types-guide"
                className={styles.articleImageLink}
                aria-label="مطالعه مقاله راهنمای جنس پارچه"
              >
                <img
                  src="/images/articles/fabric-types-guide.webp"
                  alt="راهنمای شناخت انواع پارچه لباس"
                  loading="lazy"
                />
              </Link>
              <div className={styles.articleBody}>
                <span className={styles.articleTag}>از مجله راد گالری</span>
                <h3>
                  <Link to="/blog/fabric-types-guide">
                    جنس پارچه لباس را قبل از خرید بشناسید
                  </Link>
                </h3>
                <p>
                  راهنمای کامل کرپ الیزه، کریشه، شانتون و مخمل کبریتی با مثال
                  از محصولات راد گالری
                </p>
                <Link to="/blog/fabric-types-guide" className={styles.articleLink}>
                  مطالعه مقاله
                  <FiArrowLeft aria-hidden="true" />
                </Link>
              </div>
            </div>

            <nav className={styles.quickLinks} aria-label="دسترسی سریع">
              <h3>دسترسی سریع</h3>
              <Link to="/shop">
                <FiShoppingBag aria-hidden="true" />
                فروشگاه
                <FiArrowLeft aria-hidden="true" />
              </Link>
              <Link to="/collections">
                <FiGrid aria-hidden="true" />
                دسته‌بندی محصولات
                <FiArrowLeft aria-hidden="true" />
              </Link>
              <Link to="/gift-selector">
                <FiGift aria-hidden="true" />
                کادو چی بخرم؟
                <FiArrowLeft aria-hidden="true" />
              </Link>
              <Link to="/user-panel/orders">
                <FiPackage aria-hidden="true" />
                پیگیری سفارش
                <FiArrowLeft aria-hidden="true" />
              </Link>
              <Link to="/blog">
                <FiBookOpen aria-hidden="true" />
                مجله راد گالری
                <FiArrowLeft aria-hidden="true" />
              </Link>
            </nav>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Faq;
