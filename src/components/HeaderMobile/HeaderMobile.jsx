import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoMenu, IoSearch, IoClose } from "react-icons/io5";
import { FiLogOut } from "react-icons/fi";
import styles from "./HeaderMobile.module.css";
import image1 from "../../assets/zlogo.png";
import {
  AUTH_CHANGE_EVENT,
  isLoggedIn,
  logoutUser,
} from "../../utils/auth";

const HeaderMobile = () => {
  const navigate = useNavigate();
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

  const handleLogout = () => {
    logoutUser();
    setIsMenuOpen(false);
    navigate("/", { replace: true });
  };

  // Close the menu if clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMenuOpen]);

  return (
    <header className={styles.headerMobile}>
      <div className={styles.logoContainer}>
          <img src={image1} alt="راد گالری" className={styles.logo} />
        </div>
      {/* Center: Search box */}
      <div className={styles.searchContainer}>
        <div className={styles.searchBox} dir="rtl">
          <input type="text" placeholder="در رادگالری جستجو کنید ..." />
          <IoSearch className={styles.searchIcon} />
        </div>
      </div>

      {/* Right: Hamburger Button (only if menu is closed) */}
      {!isMenuOpen && (
        <div className={styles.hamburgerContainer}>
          <button
            className={styles.hamburgerButton}
            onClick={() => setIsMenuOpen(true)}
            aria-label="Navigation menu"
          >
            <IoMenu size={45}  />
          </button>
        </div>
      )}

      {/* Menu Overlay with sliding panel */}
      {isMenuOpen && (
        <div className={styles.menuOverlay}>
          <div className={styles.menuPanel} ref={menuRef}>
            <button
              className={styles.closeButton}
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close menu"
            >
              <IoClose size={26}  />
            </button>
            <ul className={styles.menuList}>
              <li className={styles.menuItem}>
                <Link to="/" onClick={() => setIsMenuOpen(false)}>
                  صفحه اصلی
                </Link>
              </li>
              <li className={styles.menuItem}>
                <Link to="/about" onClick={() => setIsMenuOpen(false)}>
                  درباره ما
                </Link>
              </li>
              <li className={styles.menuItem}>
                <Link to="/about" onClick={() => setIsMenuOpen(false)}>
                  اخذ نمایندگی
                </Link>
              </li>
              <li className={styles.menuItem}>
                <Link to="/blog" onClick={() => setIsMenuOpen(false)}>
                  مقالات
                </Link>
              </li>
              <li className={styles.menuItem}>
                <Link to="/faq" onClick={() => setIsMenuOpen(false)}>
                  سوالات متداول
                </Link>
              </li>
              {/* New menu item for gift selection */}
              <li className={styles.menuItem}>
                <Link to="/gift-selector" onClick={() => setIsMenuOpen(false)}>
                  کادو چی بخرم؟
                </Link>
              </li>
              <li className={styles.menuItem}>
                {loggedIn ? (
                  <Link
                    to="/user-panel/account-info"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    پنل کاربری
                  </Link>
                ) : (
                  <Link to="/login" onClick={() => setIsMenuOpen(false)}>
                    ورود | ثبت نام
                  </Link>
                )}
              </li>
              {loggedIn && (
                <li className={styles.menuItem}>
                  <button
                    type="button"
                    className={styles.logoutMenuItem}
                    onClick={handleLogout}
                  >
                    <FiLogOut aria-hidden="true" />
                    خروج از حساب
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </header>
  );
};

export default HeaderMobile;
