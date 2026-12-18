import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  IoClose,
  IoMenu,
  IoSearch,
} from "react-icons/io5";
import {
  FiArrowLeft,
  FiGrid,
  FiHeart,
  FiShoppingBag,
  FiUser,
} from "react-icons/fi";
import {
  AUTH_CHANGE_EVENT,
  isLoggedIn,
  logoutUser,
} from "../../utils/auth";
import {
  CATEGORY_ITEMS,
  HEADER_NAV_ITEMS,
} from "../../data/navigation";
import logo from "../../assets/logo-rad-gallery.svg";
import styles from "./HeaderMobile.module.css";

const HeaderMobile = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn());
  const menuRef = useRef(null);

  useEffect(() => {
    const syncAuthState = () => setLoggedIn(isLoggedIn());
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuthState);
    window.addEventListener("storage", syncAuthState);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuthState);
      window.removeEventListener("storage", syncAuthState);
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = searchTerm.trim();
    if (query) {
      navigate(`/shop?title=${encodeURIComponent(query)}`);
      setSearchTerm("");
      closeMenu();
    }
  };

  const handleLogout = () => {
    logoutUser();
    closeMenu();
    navigate("/", { replace: true });
  };

  return (
    <header className={styles.headerMobile}>
      <div className={styles.topRow}>
        <Link
          to="/"
          className={styles.logoContainer}
          aria-label="راد گالری، صفحه اصلی"
        >
          <img
            src={logo}
            alt="راد گالری"
            className={styles.logo}
            width="102"
            height="41"
            decoding="async"
            fetchPriority="high"
          />
        </Link>

        <form
          className={styles.searchForm}
          role="search"
          onSubmit={handleSearchSubmit}
        >
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="جستجو در محصولات"
            aria-label="جستجو در محصولات راد گالری"
            dir="rtl"
          />
          <button
            type="submit"
            className={styles.searchButton}
            aria-label="جستجو"
          >
            <IoSearch aria-hidden="true" />
          </button>
        </form>

        <button
          type="button"
          className={styles.hamburgerButton}
          onClick={() => setIsMenuOpen(true)}
          aria-label="باز کردن منوی اصلی"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-main-menu"
        >
          <IoMenu aria-hidden="true" />
        </button>
      </div>

      {isMenuOpen && (
        <div className={styles.menuOverlay}>
          <div
            id="mobile-main-menu"
            className={styles.menuPanel}
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="منوی اصلی"
          >
            <div className={styles.menuHeader}>
              <Link to="/" className={styles.menuLogo} onClick={closeMenu}>
                <img src={logo} alt="راد گالری" />
              </Link>
              <button
                type="button"
                className={styles.closeButton}
                onClick={closeMenu}
                aria-label="بستن منو"
              >
                <IoClose aria-hidden="true" />
              </button>
            </div>

            <nav className={styles.menuNav} aria-label="منوی موبایل">
              <ul className={styles.menuList}>
                {HEADER_NAV_ITEMS.map((item) =>
                  item.dropdown ? (
                    <li key={item.to} className={styles.categoryBlock}>
                      <div className={styles.categoryHeading}>
                        <FiGrid aria-hidden="true" />
                        <span>{item.label}</span>
                      </div>
                      <div className={styles.subMenuGrid}>
                        {CATEGORY_ITEMS.map((category) => (
                          <NavLink
                            key={category.to}
                            to={category.to}
                            className={({ isActive }) =>
                              `${styles.subMenuLink} ${
                                isActive ? styles.subMenuLinkActive : ""
                              }`
                            }
                            onClick={closeMenu}
                          >
                            {category.label}
                          </NavLink>
                        ))}
                      </div>
                    </li>
                  ) : (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }) =>
                          `${styles.menuLink} ${
                            isActive ? styles.menuLinkActive : ""
                          }`
                        }
                        onClick={closeMenu}
                      >
                        <span>{item.label}</span>
                        <FiArrowLeft aria-hidden="true" />
                      </NavLink>
                    </li>
                  )
                )}
              </ul>
            </nav>

            <div className={styles.menuQuickLinks}>
              <Link
                to="/user-panel/cart"
                className={styles.quickLink}
                onClick={closeMenu}
              >
                <FiShoppingBag aria-hidden="true" />
                سبد خرید
              </Link>
              <Link
                to="/user-panel/wishlist"
                className={styles.quickLink}
                onClick={closeMenu}
              >
                <FiHeart aria-hidden="true" />
                علاقه‌مندی‌ها
              </Link>
              <Link
                to={
                  loggedIn ? "/user-panel/account-info" : "/login"
                }
                className={`${styles.quickLink} ${styles.quickLinkPrimary}`}
                onClick={closeMenu}
              >
                <FiUser aria-hidden="true" />
                {loggedIn ? "پنل کاربری" : "ورود | ثبت نام"}
              </Link>
              {loggedIn && (
                <button
                  type="button"
                  className={`${styles.quickLink} ${styles.logoutLink}`}
                  onClick={handleLogout}
                >
                  خروج از حساب
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default HeaderMobile;
