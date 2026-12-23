import React, { lazy } from "react";
import Header from "../components/Header/Header";
import Collections from "../components/Collections/Collections";
import Bestsellers from "../components/Bestsellers/Bestsellers";
import DeferredSection from "../components/DeferredSection/DeferredSection";
import styles from "./Home.module.css";
import BannerSlider from "../components/BannerSlider/BannerSlider";
import { SITE_NAME, SITE_URL, useSeo } from "../utils/seo";

const DailyOffers = lazy(() =>
  import("../components/DailyOffers/DailyOffers")
);
const Articles = lazy(() => import("../components/Articles/Articles"));
const NewArrivals = lazy(() =>
  import("../components/NewArrivals/NewArrivals")
);
const Footer = lazy(() => import("../components/Footer/Footer"));

const HOME_TITLE =
  "راد گالری | خرید پوشاک زنانه، نوجوان و کودک با ارسال سراسر ایران";

const HOME_DESCRIPTION =
  "خرید آنلاین مانتو، شومیز، لباس مجلسی و پوشاک نوجوان، بزرگسال و کودک از راد گالری؛ طراحی ایرانی، قیمت مناسب، پرداخت امن و ارسال به سراسر ایران.";

const HOME_KEYWORDS = [
  "راد گالری",
  "خرید پوشاک زنانه",
  "مانتو مجلسی",
  "شومیز زنانه",
  "عبای مجلسی",
  "لباس نوجوان دختر",
  "لباس کودک",
  "ست مادر و کودک",
  "فروشگاه پوشاک اصفهان",
  "خرید آنلاین لباس",
];

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      inLanguage: "fa-IR",
      description: HOME_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/shop?title={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "ClothingStore",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: "Rad Gallery",
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/images/logo.png`,
      image: `${SITE_URL}/images/articles/yalda-night-clothing.webp`,
      description: HOME_DESCRIPTION,
      telephone: "+989174189802",
      priceRange: "$$",
      address: {
        "@type": "PostalAddress",
        streetAddress: "شهرک نگین، خیابان صدر شمالی، خیابان معرفت، خیابان اندیشه",
        addressLocality: "اصفهان",
        addressRegion: "اصفهان",
        addressCountry: "IR",
      },
      sameAs: [
        "https://instagram.com/rad_gallery_",
        "https://eitaa.com/radgallery",
        "https://wa.me/989174189802",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+989174189802",
        contactType: "customer service",
        availableLanguage: "Persian",
      },
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: `${SITE_URL}/`,
      name: HOME_TITLE,
      description: HOME_DESCRIPTION,
      inLanguage: "fa-IR",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

const Home = () => {
  useSeo({
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    path: "/",
    image: "/images/articles/yalda-night-clothing.webp",
    keywords: HOME_KEYWORDS,
    jsonLd: HOME_JSON_LD,
  });

  return (
    <div className={styles.home}>
      <h1 className={styles.srOnly}>
        راد گالری؛ فروشگاه آنلاین پوشاک زنانه، نوجوان و کودک
      </h1>

      <Header />
      <BannerSlider />

      <main className={styles.content} aria-label="محصولات و مطالب راد گالری">
        <Collections />
        <Bestsellers />
        <DeferredSection fallbackHeight={320}>
          <DailyOffers />
        </DeferredSection>
        <DeferredSection fallbackHeight={620}>
          <Articles />
        </DeferredSection>
        <DeferredSection fallbackHeight={320}>
          <NewArrivals />
        </DeferredSection>
      </main>
      <DeferredSection fallbackHeight={420} rootMargin="400px 0px">
        <Footer />
      </DeferredSection>
    </div>
  );
};

export default Home;
