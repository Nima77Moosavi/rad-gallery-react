import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { GrFormNext, GrFormPrevious } from "react-icons/gr";
import { FiArrowLeft } from "react-icons/fi";
import { MdAutoAwesome } from "react-icons/md";
import styles from "./BannerSlider.module.css";

// Import banner product images
import shomizCream from "../../assets/banners/banner-shomiz-cream.webp";
import shomizWhite from "../../assets/banners/banner-shomiz-white.webp";
import abayaGreen from "../../assets/banners/banner-abaya-green.webp";
import abayaPink from "../../assets/banners/banner-abaya-pink.webp";
import mahrokhOne from "../../assets/banners/banner-mahrokh-1.webp";
import mahrokhTwo from "../../assets/banners/banner-mahrokh-2.webp";

const realSlides = [
  {
    id: "shomiz-negargar",
    theme: styles.themeSand,
    eyebrow: "کالکشن پاییزه",
    titleLead: "شومیز و شلوار",
    titleHighlight: "نقش‌نگار",
    subtitle: "طراحی‌های ظریف با رنگ‌های آرام پاییزی",
    cta: "مشاهده محصول",
    link: "/productDetails/شومیز-و-شلوار-نقشنگار-33",
    images: [
      {
        src: shomizCream,
        alt: "شومیز و شلوار نقش‌نگار",
        className: styles.photoMain,
        position: "50% 16%",
      },
      {
        src: shomizWhite,
        alt: "شومیز و شلوار نقش‌نگار",
        className: styles.photoSecondary,
        position: "50% 18%",
      },
    ],
  },
  {
    id: "abaya-sana",
    theme: styles.themeRose,
    eyebrow: "پیشنهاد ویژه",
    titleLead: "عبای مجلسی",
    titleHighlight: "ثنا",
    subtitle: "شکوه و ظرافت در مهمانی‌های به‌یادماندنی",
    cta: "مشاهده محصول",
    link: "/productDetails/عبای-مجلسی-ثنا-32",
    images: [
      {
        src: abayaGreen,
        alt: "عبای مجلسی ثنا",
        className: styles.photoMain,
        position: "50% 14%",
      },
      {
        src: abayaPink,
        alt: "عبای مجلسی ثنا",
        className: styles.photoSecondary,
        position: "50% 16%",
      },
    ],
  },
  {
    id: "abaya-mahrokh",
    theme: styles.themeSage,
    eyebrow: "محبوب مشتریان",
    titleLead: "عبای",
    titleHighlight: "ماهرخ",
    subtitle: "وقار و سادگی در هر لحظه",
    cta: "مشاهده محصول",
    link: "/productDetails/عبای-ماهرخ-31",
    images: [
      {
        src: mahrokhOne,
        alt: "عبای ماهرخ",
        className: styles.photoMain,
        position: "50% 16%",
      },
      {
        src: mahrokhTwo,
        alt: "عبای ماهرخ",
        className: styles.photoSecondary,
        position: "50% 14%",
      },
    ],
  },
];

if (typeof document !== "undefined") {
  const preload = document.createElement("link");
  preload.rel = "preload";
  preload.as = "image";
  preload.href = shomizCream;
  preload.setAttribute("fetchpriority", "high");
  document.head.appendChild(preload);
}

const BannerSlider = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [isAutoPlaying, setIsAutoPlaying] = useState(() => {
    if (typeof window === "undefined") return true;
    return (
      !window.matchMedia ||
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  });
  const autoPlayTimer = useRef(null);
  const touchStartX = useRef(null);
  const totalSlides = realSlides.length;

  const showSlide = useCallback(
    (nextIndex) => {
      if (nextIndex === currentIndex) return;
      const isWrap = Math.abs(nextIndex - currentIndex) > 1;
      if (isWrap) {
        setTransitionEnabled(false);
        setCurrentIndex(nextIndex);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setTransitionEnabled(true));
        });
      } else {
        setCurrentIndex(nextIndex);
      }
    },
    [currentIndex]
  );

  const nextSlide = useCallback(() => {
    showSlide((currentIndex + 1) % totalSlides);
  }, [currentIndex, showSlide, totalSlides]);

  const prevSlide = useCallback(() => {
    showSlide((currentIndex - 1 + totalSlides) % totalSlides);
  }, [currentIndex, showSlide, totalSlides]);

  // Auto-play functionality
  useEffect(() => {
    if (!isAutoPlaying) return undefined;
    autoPlayTimer.current = setInterval(nextSlide, 4500);
    return () => clearInterval(autoPlayTimer.current);
  }, [isAutoPlaying, nextSlide]);

  const handleMouseEnter = () => setIsAutoPlaying(false);
  const handleMouseLeave = () => setIsAutoPlaying(true);

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
    setIsAutoPlaying(false);
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const deltaX = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0) nextSlide();
      else prevSlide();
    }
    setIsAutoPlaying(true);
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "ArrowRight") nextSlide();
      if (event.key === "ArrowLeft") prevSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextSlide, prevSlide]);

  return (
    <section
      className={styles.bannerWrapper}
      aria-label="پیشنهادهای ویژه راد گالری"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className={styles.sliderWindow}>
        <button
          type="button"
          className={`${styles.navButton} ${styles.prevButton}`}
          onClick={prevSlide}
          aria-label="اسلاید قبلی"
        >
          <GrFormPrevious aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`${styles.navButton} ${styles.nextButton}`}
          onClick={nextSlide}
          aria-label="اسلاید بعدی"
        >
          <GrFormNext aria-hidden="true" />
        </button>

        <div className={styles.trackContainer}>
          <div
            className={styles.track}
            style={{
              transform: `translateX(-${currentIndex * 100}%)`,
              transition: transitionEnabled
                ? "transform 0.55s cubic-bezier(0.22, 0.61, 0.36, 1)"
                : "none",
            }}
          >
            {realSlides.map((slide, index) => {
              const isActive = index === currentIndex;
              const SlideTitle = index === 0 ? "h2" : "p";

              return (
                <div
                  key={slide.id}
                  className={`${styles.slide} ${slide.theme}`}
                  aria-hidden={!isActive}
                >
                  <span className={styles.decorRing} aria-hidden="true" />
                  <span className={styles.decorDot} aria-hidden="true" />

                  <div className={styles.content}>
                    <span className={styles.eyebrow}>
                      <MdAutoAwesome aria-hidden="true" />
                      {slide.eyebrow}
                    </span>

                    <SlideTitle className={styles.title}>
                      <span className={styles.titleLead}>
                        {slide.titleLead}
                      </span>
                      <span className={styles.titleHighlight}>
                        {slide.titleHighlight}
                      </span>
                    </SlideTitle>

                    <p className={styles.subtitle}>{slide.subtitle}</p>

                    <Link
                      to={slide.link}
                      className={styles.cta}
                      tabIndex={isActive ? 0 : -1}
                    >
                      {slide.cta}
                      <FiArrowLeft aria-hidden="true" />
                    </Link>
                  </div>

                  <div className={styles.media}>
                    {slide.images.map((image, imageIndex) => (
                      <div
                        key={imageIndex}
                        className={`${styles.photo} ${image.className}`}
                      >
                        <img
                          src={image.src}
                          alt={image.alt}
                          className={styles.photoImage}
                          style={{ objectPosition: image.position }}
                          width="600"
                          height="600"
                          loading={index === 0 ? "eager" : "lazy"}
                          fetchPriority={
                            index === 0 && image.className === styles.photoMain
                              ? "high"
                              : "low"
                          }
                          decoding="async"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.pagination}>
          {realSlides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className={`${styles.paginationDot} ${
                currentIndex === index ? styles.activeDot : ""
              }`}
              onClick={() => showSlide(index)}
              aria-label={`نمایش اسلاید ${index + 1}`}
              aria-current={currentIndex === index ? "true" : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default BannerSlider;
