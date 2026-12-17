import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GrFormNext, GrFormPrevious } from "react-icons/gr";
import {
  IoClose,
  IoExpandOutline,
  IoRefreshOutline,
} from "react-icons/io5";
import { MdZoomIn, MdZoomOut } from "react-icons/md";
import styles from "./ImageSlider.module.css";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

const clampZoom = (value) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

const ImageSlider = ({ images }) => {
  const [currentImage, setCurrentImage] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const overlayRef = useRef(null);
  const zoomRef = useRef(zoom);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  const imageCount = images?.length || 0;

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const resetView = useCallback(() => {
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
    setIsDragging(false);
  }, []);

  const applyZoom = useCallback((nextZoom) => {
    const clamped = clampZoom(nextZoom);
    setZoom(clamped);
    if (clamped === MIN_ZOOM) {
      setOffset({ x: 0, y: 0 });
    }
  }, []);

  const openLightbox = () => {
    resetView();
    setIsOpen(true);
  };

  const closeLightbox = useCallback(() => {
    setIsOpen(false);
    resetView();
  }, [resetView]);

  const showPrev = useCallback(() => {
    if (!imageCount) return;
    setCurrentImage((prev) => (prev === 0 ? imageCount - 1 : prev - 1));
    resetView();
  }, [imageCount, resetView]);

  const showNext = useCallback(() => {
    if (!imageCount) return;
    setCurrentImage((prev) => (prev === imageCount - 1 ? 0 : prev + 1));
    resetView();
  }, [imageCount, resetView]);

  // قفل اسکرول صفحه هنگام باز بودن نمایش تمام‌صفحه
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // زوم با اسکرول ماوس
  useEffect(() => {
    if (!isOpen) return undefined;

    const overlay = overlayRef.current;
    if (!overlay) return undefined;

    const handleWheel = (event) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      applyZoom(zoomRef.current + delta);
    };

    overlay.addEventListener("wheel", handleWheel, { passive: false });
    return () => overlay.removeEventListener("wheel", handleWheel);
  }, [isOpen, applyZoom]);

  // کنترل‌های کیبورد
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        showNext();
      } else if (event.key === "ArrowRight") {
        showPrev();
      } else if (event.key === "+" || event.key === "=") {
        applyZoom(zoomRef.current + ZOOM_STEP);
      } else if (event.key === "-") {
        applyZoom(zoomRef.current - ZOOM_STEP);
      } else if (event.key === "0") {
        applyZoom(MIN_ZOOM);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeLightbox, showNext, showPrev, applyZoom]);

  if (!images || images.length === 0) {
    return <div>No images available</div>;
  }

  const handlePointerDown = (event) => {
    if (zoom <= 1) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event) => {
    if (!isDragging) return;
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  };

  const handlePointerUp = (event) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleDoubleClick = () => {
    if (zoom > 1) {
      resetView();
    } else {
      applyZoom(2);
    }
  };

  const closeOnBackdrop = (event) => {
    if (event.target === event.currentTarget) {
      closeLightbox();
    }
  };

  return (
    <div className={styles.sliderContainer}>
      <img
        src={images[currentImage].image}
        alt={`product image ${currentImage + 1}`}
        className={`${styles.sliderImage} ${styles.clickableImage}`}
        onClick={openLightbox}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openLightbox();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="مشاهده تصویر محصول در حالت تمام‌صفحه و زوم"
        title="برای مشاهده تمام‌صفحه و زوم کلیک کنید"
      />
      <span className={styles.zoomHint} aria-hidden="true">
        <IoExpandOutline />
      </span>

      <GrFormNext
        className={styles.prevButton}
        onClick={() =>
          setCurrentImage((prev) =>
            prev === 0 ? images.length - 1 : prev - 1
          )
        }
      />
      <GrFormPrevious
        className={styles.nextButton}
        onClick={() =>
          setCurrentImage((prev) =>
            prev === images.length - 1 ? 0 : prev + 1
          )
        }
      />
      <div className={styles.thumbnailContainer}>
        {images.map((img, index) => (
          <img
            key={index}
            src={img.image}
            alt={`thumbnail ${index + 1}`}
            className={`${styles.thumbnail} ${
              index === currentImage ? styles.activeThumbnail : ""
            }`}
            onClick={() => setCurrentImage(index)}
          />
        ))}
      </div>

      {isOpen &&
        createPortal(
          <div
            ref={overlayRef}
            className={styles.lightbox}
            role="dialog"
            aria-modal="true"
            aria-label="نمایش تمام‌صفحه تصویر محصول"
            onClick={closeOnBackdrop}
          >
            <button
              type="button"
              className={styles.closeButton}
              onClick={closeLightbox}
              aria-label="بستن نمایش تمام‌صفحه"
            >
              <IoClose />
            </button>

            <div
              className={styles.lightboxToolbar}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => applyZoom(zoom - ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="کوچک‌نمایی"
              >
                <MdZoomOut />
              </button>
              <span aria-live="polite">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => applyZoom(zoom + ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="بزرگ‌نمایی"
              >
                <MdZoomIn />
              </button>
              <button
                type="button"
                onClick={() => applyZoom(MIN_ZOOM)}
                disabled={zoom === MIN_ZOOM}
                aria-label="بازنشانی زوم"
              >
                <IoRefreshOutline />
              </button>
            </div>

            {images.length > 1 && (
              <button
                type="button"
                className={`${styles.lightboxNav} ${styles.lightboxPrev}`}
                onClick={showPrev}
                aria-label="تصویر قبلی"
              >
                <GrFormNext />
              </button>
            )}

            <div className={styles.lightboxStage} onClick={closeOnBackdrop}>
              <img
                src={images[currentImage].image}
                alt={`product image ${currentImage + 1}`}
                className={`${styles.lightboxImage} ${
                  zoom > 1 ? styles.zoomedImage : ""
                } ${isDragging ? styles.draggingImage : ""}`}
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                }}
                onClick={(event) => event.stopPropagation()}
                onDoubleClick={handleDoubleClick}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                draggable={false}
              />
            </div>

            {images.length > 1 && (
              <button
                type="button"
                className={`${styles.lightboxNav} ${styles.lightboxNext}`}
                onClick={showNext}
                aria-label="تصویر بعدی"
              >
                <GrFormPrevious />
              </button>
            )}

            <div className={styles.lightboxHint}>
              برای زوم از دکمه‌ها، اسکرول ماوس یا دوبار کلیک استفاده کنید
              {zoom > 1 ? " • برای جابه‌جایی، تصویر را بکشید" : ""}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default ImageSlider;
