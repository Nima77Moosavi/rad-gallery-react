import React, { useEffect, useRef, useState } from "react";

const PLACEHOLDER_IMAGE =
  "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";

const LazyImage = ({
  src,
  alt = "",
  priority = false,
  rootMargin = "160px 0px",
  threshold = 0.01,
  className,
  width,
  height,
  ...rest
}) => {
  const imgRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(priority);

  useEffect(() => {
    if (priority) {
      setShouldLoad(true);
      return undefined;
    }
    if (!src) return undefined;

    const node = imgRef.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [priority, rootMargin, threshold, src]);

  return (
    <img
      ref={imgRef}
      src={shouldLoad && src ? src : PLACEHOLDER_IMAGE}
      alt={shouldLoad ? alt : ""}
      className={className}
      width={width}
      height={height}
      loading={shouldLoad ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "low"}
      decoding="async"
      aria-hidden={!shouldLoad ? "true" : undefined}
      {...rest}
    />
  );
};

export default LazyImage;
