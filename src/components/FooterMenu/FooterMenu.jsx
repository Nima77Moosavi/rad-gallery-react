import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  IoBagOutline,
  IoCartOutline,
  IoHomeOutline,
  IoPersonOutline,
} from "react-icons/io5";
import { AUTH_CHANGE_EVENT, isLoggedIn } from "../../utils/auth";
import styles from "./FooterMenu.module.css";

const FooterMenu = () => {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 900
  );
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn());

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth <= 900);
    };

    const syncAuthState = () => setLoggedIn(isLoggedIn());

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuthState);
    window.addEventListener("storage", syncAuthState);

    return () => {
      window.removeEventListener("resize", checkScreenSize);
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuthState);
      window.removeEventListener("storage", syncAuthState);
    };
  }, []);

  if (!isMobile) return null;

  const linkClass = ({ isActive }) =>
    `${styles.footerLink} ${isActive ? styles.active : ""}`;

  return (
    <nav className={styles.container} aria-label="منوی پایین موبایل">
      <ul className={styles.footerul}>
        <li>
          <NavLink to="/" end className={linkClass}>
            <span className={styles.iconWrap}>
              <IoHomeOutline aria-hidden="true" />
            </span>
            <span>خانه</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/shop" className={linkClass}>
            <span className={styles.iconWrap}>
              <IoBagOutline aria-hidden="true" />
            </span>
            <span>فروشگاه</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/user-panel/cart" className={linkClass}>
            <span className={styles.iconWrap}>
              <IoCartOutline aria-hidden="true" />
            </span>
            <span>سبد خرید</span>
          </NavLink>
        </li>
        <li>
          <NavLink
            to={loggedIn ? "/user-panel/account-info" : "/login"}
            className={linkClass}
          >
            <span className={styles.iconWrap}>
              <IoPersonOutline aria-hidden="true" />
            </span>
            <span>{loggedIn ? "حساب من" : "ورود"}</span>
          </NavLink>
        </li>
      </ul>
    </nav>
  );
};

export default FooterMenu;
