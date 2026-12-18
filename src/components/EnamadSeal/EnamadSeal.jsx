// EnamadSeal.jsx
import React, { useEffect, useRef } from "react";

// کد نماد اعتماد الکترونیکی (بدون هیچ تغییری نسبت به کد ارائه‌شده)
const ENAMAD_HTML = `<a referrerpolicy='origin' target='_blank' rel='noopener noreferrer' href='https://trustseal.enamad.ir/?id=640350&Code=Hl7X30QGUFqhkboBVxpfbzGI5cFqvxy2' aria-label='نماد اعتماد الکترونیکی اینماد راد گالری'><img referrerpolicy='origin' loading='lazy' decoding='async' width='125' height='136' src='https://trustseal.enamad.ir/logo.aspx?id=640350&Code=Hl7X30QGUFqhkboBVxpfbzGI5cFqvxy2' alt='نماد اعتماد الکترونیکی اینماد' style='cursor:pointer' code='Hl7X30QGUFqhkboBVxpfbzGI5cFqvxy2'></a>`;

const LOCAL_LOGO = "/images/enamad-logo.png";

export default function EnamadSeal() {
  const wrapperRef = useRef(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const img = wrapper?.querySelector("img");
    if (!img) return;

    // اگر تصویر سایت اینماد در دسترس نبود (مثلاً روی localhost)، نسخه محلی نمایش داده می‌شود
    const applyLocalFallback = () => {
      if (!img.getAttribute("src")?.includes(LOCAL_LOGO)) {
        img.src = LOCAL_LOGO;
      }
    };

    img.addEventListener("error", applyLocalFallback);
    if (img.complete && img.naturalWidth === 0) {
      applyLocalFallback();
    }

    return () => img.removeEventListener("error", applyLocalFallback);
  }, []);

  return (
    <div ref={wrapperRef} dangerouslySetInnerHTML={{ __html: ENAMAD_HTML }} />
  );
}
