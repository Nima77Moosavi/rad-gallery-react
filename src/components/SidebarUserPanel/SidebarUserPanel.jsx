import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FiLogOut } from "react-icons/fi";
import { logoutUser } from "../../utils/auth";
import styles from "./SidebarUserPanel.module.css";

const SidebarUserPanel = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate("/", { replace: true });
  };

  return (
    <nav className={styles.sidebarNav}>
      <NavLink
        to="/user-panel/account-info"
        className={({ isActive }) => (isActive ? styles.active : "")}
      >
        اطلاعات حساب
      </NavLink>
      <NavLink
        to="/user-panel/cart"
        className={({ isActive }) => (isActive ? styles.active : "")}
      >
        سبد خرید
      </NavLink>
      <NavLink
        to="/user-panel/orders"
        className={({ isActive }) => (isActive ? styles.active : "")}
      >
        سفارش‌ها
      </NavLink>
      <NavLink
        to="/user-panel/wishlist"
        className={({ isActive }) => (isActive ? styles.active : "")}
      >
        علاقه‌مندی‌ها
      </NavLink>
      <NavLink
        to="/user-panel/reviews"
        className={({ isActive }) => (isActive ? styles.active : "")}
      >
        دیدگاه‌ها
      </NavLink>
      <NavLink
        to="/user-panel/addresses"
        className={({ isActive }) => (isActive ? styles.active : "")}
      >
        آدرس‌ها
      </NavLink>

      <button
        type="button"
        className={styles.logoutButton}
        onClick={handleLogout}
      >
        <FiLogOut aria-hidden="true" />
        خروج از حساب
      </button>
    </nav>
  );
};

export default SidebarUserPanel;
