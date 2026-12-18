import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { IoSearch } from "react-icons/io5";
import { FaCartShopping } from "react-icons/fa6";
import {
  FiArrowLeft,
  FiChevronDown,
  FiHeart,
  FiUser,
} from "react-icons/fi";
import axiosInstance from "../../utils/axiosInstance";
import { API_URL } from "../../config";
import { AUTH_CHANGE_EVENT, isLoggedIn } from "../../utils/auth";
import { FavoritesContext } from "../../context/FavoritesContext";
import {
  CATEGORY_ITEMS,
  HEADER_NAV_ITEMS,
} from "../../data/navigation";
import styles from "./HeaderDesktop.module.css";
import logo from "../../assets/logo-rad-gallery.svg";

const CATEGORY_ROUTES = [
  "/collections",
  "/nojavan",
  "/bozorgsal",
  "/madarkodak",
  "/ebadat",
  "/kifkafsh",
];

const HeaderDesktop = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const suggestionsRef = useRef(null);
  const categoriesRef = useRef(null);
  const { favorites = [] } = useContext(FavoritesContext) || {};

  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn());

  const isCategoryRoute = CATEGORY_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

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
    const handleClickOutside = (event) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
      if (
        categoriesRef.current &&
        !categoriesRef.current.contains(event.target)
      ) {
        setCategoriesOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchTerm.trim();
    if (!showSuggestions || q.length < 2) {
      setSuggestions([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      try {
        const { data } = await axiosInstance.get(
          `${API_URL}api/store/products/?title=${encodeURIComponent(q)}`
        );
        const list = Array.isArray(data) ? data : data?.results || [];
        setSuggestions(list.slice(0, 5));
      } catch {
        setSuggestions([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, showSuggestions]);

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setShowSuggestions(true);
  };

  const closeSuggestions = () => {
    setShowSuggestions(false);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = searchTerm.trim();
    closeSuggestions();
    if (query) {
      navigate(`/shop?title=${encodeURIComponent(query)}`);
      setSearchTerm("");
    }
  };

  const closeCategories = () => setCategoriesOpen(false);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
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
              width="160"
              height="63"
              decoding="async"
              fetchPriority="high"
            />
          </Link>

          <div className={styles.searchContainer} ref={suggestionsRef}>
            <form
              className={styles.searchForm}
              role="search"
              onSubmit={handleSearchSubmit}
            >
              <input
                type="search"
                value={searchTerm}
                onChange={handleSearchChange}
                onFocus={() => setShowSuggestions(true)}
                placeholder="جستجو در محصولات راد گالری..."
                aria-label="جستجو در محصولات"
                dir="rtl"
                autoComplete="off"
              />
              <button
                type="submit"
                className={styles.searchButton}
                aria-label="جستجو"
              >
                <IoSearch aria-hidden="true" />
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <ul className={styles.suggestionsList}>
                {suggestions.map((product) => (
                  <li key={product.id} className={styles.suggestionItem}>
                    <Link
                      to={`/productDetails/${product.url_title}-${product.id}`}
                      onClick={closeSuggestions}
                    >
                      <span className={styles.suggestionTitle}>
                        {product.title}
                      </span>
                      <span className={styles.suggestionMeta}>
                        {product.variants?.[0]?.price
                          ? `${Number(
                              product.variants[0].price
                            ).toLocaleString("fa-IR")} تومان`
                          : "مشاهده محصول"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={styles.actions}>
            <Link
              to="/user-panel/wishlist"
              className={styles.actionLink}
              aria-label={`علاقه‌مندی‌ها${
                favorites.length ? ` (${favorites.length})` : ""
              }`}
            >
              <span className={styles.actionIcon}>
                <FiHeart aria-hidden="true" />
                {favorites.length > 0 && (
                  <b className={styles.badge}>
                    {favorites.length.toLocaleString("fa-IR")}
                  </b>
                )}
              </span>
              <span className={styles.actionText}>علاقه‌مندی‌ها</span>
            </Link>

            <Link
              to="/user-panel/cart"
              className={styles.actionLink}
              aria-label="سبد خرید"
            >
              <span className={styles.actionIcon}>
                <FaCartShopping aria-hidden="true" />
              </span>
              <span className={styles.actionText}>سبد خرید</span>
            </Link>

            {loggedIn ? (
              <Link
                to="/user-panel/account-info"
                className={`${styles.actionLink} ${styles.loginAction}`}
              >
                <FiUser aria-hidden="true" />
                پنل کاربری
              </Link>
            ) : (
              <Link
                to="/login"
                className={`${styles.actionLink} ${styles.loginAction}`}
              >
                <FiUser aria-hidden="true" />
                ورود | ثبت نام
              </Link>
            )}
          </div>
        </div>
      </div>

      <nav className={styles.navBar} aria-label="منوی اصلی">
        <ul className={styles.navList}>
          {HEADER_NAV_ITEMS.map((item) =>
            item.dropdown ? (
              <li
                key={item.to}
                ref={categoriesRef}
                className={styles.dropdownItem}
                onMouseEnter={() => setCategoriesOpen(true)}
                onMouseLeave={() => setCategoriesOpen(false)}
              >
                <button
                  type="button"
                  className={`${styles.navLink} ${
                    styles.navDropdownButton
                  } ${
                    categoriesOpen || isCategoryRoute
                      ? styles.navLinkActive
                      : ""
                  }`}
                  onClick={() => setCategoriesOpen(true)}
                  aria-expanded={categoriesOpen}
                  aria-haspopup="true"
                >
                  {item.label}
                  <FiChevronDown
                    className={`${styles.chevron} ${
                      categoriesOpen ? styles.chevronOpen : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {categoriesOpen && (
                  <div
                    className={styles.dropdownMenu}
                    onMouseEnter={() => setCategoriesOpen(true)}
                  >
                    <div className={styles.dropdownPanel}>
                      {CATEGORY_ITEMS.map((category) => (
                        <NavLink
                          key={category.to}
                          to={category.to}
                          className={styles.dropdownLink}
                          onClick={closeCategories}
                        >
                          <span>{category.label}</span>
                          <FiArrowLeft aria-hidden="true" />
                        </NavLink>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            ) : (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `${styles.navLink} ${
                      isActive ? styles.navLinkActive : ""
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            )
          )}
        </ul>
      </nav>
    </header>
  );
};

export default HeaderDesktop;
