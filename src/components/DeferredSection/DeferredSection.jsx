import React, { Suspense, useEffect, useRef, useState } from "react";

const DeferredSection = ({
  children,
  fallbackHeight = 320,
  rootMargin = "200px 0px",
  timeout = 6000,
}) => {
  const [mounted, setMounted] = useState(false);
  const placeholderRef = useRef(null);

  useEffect(() => {
    if (mounted) return undefined;

    const node = placeholderRef.current;
    let timer;

    const mount = () => setMounted(true);

    if (typeof IntersectionObserver === "undefined" || !node) {
      mount();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          mount();
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    timer = window.setTimeout(mount, timeout);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [mounted, rootMargin, timeout]);

  if (!mounted) {
    return (
      <div
        ref={placeholderRef}
        style={{ minHeight: fallbackHeight }}
        aria-hidden="true"
      />
    );
  }

  return (
    <Suspense
      fallback={
        <div style={{ minHeight: fallbackHeight }} aria-hidden="true" />
      }
    >
      {children}
    </Suspense>
  );
};

export default DeferredSection;
