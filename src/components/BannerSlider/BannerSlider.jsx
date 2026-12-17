// src/components/BannerSlider/BannerSlider.jsx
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
import mahrokhOne from "../../assets/banners/banner-mahrokh-1.jpg";
import mahrokhTwo from "../../assets/banners/banner-mahrokh-2.jpg";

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

const BannerSlider = () => {
  // Create infinite loop by cloning first and last slides
  const slides = [
    { ...realSlides[realSlides.length - 1], isClone: true },
    ...realSlides,
    { ...realSlides[0], isClone: true },
  ];

  const [currentIndex, setCurrentIndex] = useState(1); // Start at first real slide
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const trackRef = useRef(null);
  const autoPlayTimer = useRef(null);
  const touchStartX = useRef(null);

  // Handle next slide
  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev >= slides.length - 1) return prev; // Wait for transition end
      return prev + 1;
    });
  }, [slides.length]);

  // Handle previous slide
  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev <= 0) return prev; // Wait for transition end
      return prev - 1;
    });
  }, []);

  // Reset position when reaching cloned slides
  const handleTransitionEnd = useCallback(() => {
    if (currentIndex >= slides.length - 1) {
      setTransitionEnabled(false);
      setCurrentIndex(1); // Jump to first real slide
    } else if (currentIndex <= 0) {
      setTransitionEnabled(false);
      setCurrentIndex(slides.length - 2); // Jump to last real slide
    }
  }, [currentIndex, slides.length]);

  // Re-enable transition after reset
  useEffect(() => {
    if (!transitionEnabled) {
      requestAnimationFrame(() => {
        setTransitionEnabled(true);
      });
    }
  }, [transitionEnabled]);

  // Auto-play functionality
  useEffect(() => {
    if (isAutoPlaying) {
      autoPlayTimer.current = setInterval(() => {
        nextSlide();
      }, 4500);
    } else {
      clearInterval(autoPlayTimer.current);
    }

    return () => clearInterval(autoPlayTimer.current);
  }, [isAutoPlaying, nextSlide]);

  // Pause on hover
  const handleMouseEnter = () => setIsAutoPlaying(false);
  const handleMouseLeave = () => setIsAutoPlaying(true);

  // Touch swipe support (mobile)
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    setIsAutoPlaying(false);
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0) nextSlide();
      else prevSlide();
    }
    setIsAutoPlaying(true);
  };

  // Add keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowRight") nextSlide();
      if (e.key === "ArrowLeft") prevSlide();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextSlide, prevSlide]);

  return (
    <div
      className={styles.bannerWrapper}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className={styles.sliderWindow}>
        {/* Navigation buttons */}
        <button
          className={`${styles.navButton} ${styles.prevButton}`}
          onClick={prevSlide}
          aria-label="اسلاید قبلی"
        >
          <GrFormPrevious />
        </button>
        <button
          className={`${styles.navButton} ${styles.nextButton}`}
          onClick={nextSlide}
          aria-label="اسلاید بعدی"
        >
          <GrFormNext />
        </button>

        {/* Slides track */}
        <div className={styles.trackContainer}>
          <div
            ref={trackRef}
            className={styles.track}
            style={{
              transform: `translateX(-${currentIndex * 100}%)`,
              transition: transitionEnabled
                ? "transform 0.55s cubic-bezier(0.22, 0.61, 0.36, 1)"
                : "none",
            }}
            onTransitionEnd={handleTransitionEnd}
          >
            {slides.map((slide, index) => (
              <div
                key={`${slide.id}-${index}`}
                className={`${styles.slide} ${slide.theme}`}
                aria-hidden={slide.isClone || undefined}
              >
                <span className={styles.decorRing} aria-hidden="true" />
                <span className={styles.decorDot} aria-hidden="true" />

                <div className={styles.content}>
                  <span className={styles.eyebrow}>
                    <MdAutoAwesome aria-hidden="true" />
                    {slide.eyebrow}
                  </span>

                  <h2 className={styles.title}>
                    <span className={styles.titleLead}>{slide.titleLead}</span>
                    <span className={styles.titleHighlight}>
                      {slide.titleHighlight}
                    </span>
                  </h2>

                  <p className={styles.subtitle}>{slide.subtitle}</p>

                  <Link
                    to={slide.link}
                    className={styles.cta}
                    tabIndex={slide.isClone ? -1 : undefined}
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
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pagination indicators */}
        <div className={styles.pagination}>
          {realSlides.map((slide, index) => (
            <button
              key={slide.id}
              className={`${styles.paginationDot} ${
                currentIndex === index + 1 ? styles.activeDot : ""
              }`}
              onClick={() => setCurrentIndex(index + 1)}
              aria-label={`نمایش اسلاید ${index + 1}`}
              aria-current={currentIndex === index + 1 ? "true" : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default BannerSlider;
