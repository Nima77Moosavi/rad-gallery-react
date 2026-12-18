import React, { useEffect, useState } from "react";
import HeaderDesktop from "../HeaderDesktop/HeaderDesktop";
import HeaderMobile from "../HeaderMobile/HeaderMobile";
import styles from "./Header.module.css";

const Header = () => {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 900
  );

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 900);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className={styles.header}>
      {isMobile ? <HeaderMobile /> : <HeaderDesktop />}
    </div>
  );
};

export default Header;
