// src/components/ContactButton/ContactButton.jsx
import React, { useState } from "react";
import {
  FaTelegramPlane,
  FaWhatsapp,
  FaPhoneAlt,
  FaInstagram,
} from "react-icons/fa";
import styles from "./ContactButton.module.css";

const ContactButton = () => {
  const [open, setOpen] = useState(false);
  const toggleOptions = () => setOpen((prev) => !prev);

  return (
    <div className={`${styles.contactContainer} ${open ? styles.open : ""}`}>
      <button
        type="button"
        className={styles.contactMainButton}
        onClick={toggleOptions}
        aria-expanded={open}
        aria-label="راه‌های تماس با ما"
      >
        <span>تماس با ما</span>
      </button>

      <a
        href="https://t.me/+989174179802"
        target="_blank"
        rel="noopener noreferrer"
        className={`${styles.contactOption} ${styles.option1}`}
        aria-label="تلگرام راد گالری"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
      >
        <FaTelegramPlane size={22} aria-hidden="true" />
      </a>

      <a
        href="https://wa.me/989174189802"
        target="_blank"
        rel="noopener noreferrer"
        className={`${styles.contactOption} ${styles.option2}`}
        aria-label="واتساپ راد گالری"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
      >
        <FaWhatsapp size={22} aria-hidden="true" />
      </a>

      <a
        href="tel:989174189802"
        className={`${styles.contactOption} ${styles.option3}`}
        aria-label="تماس تلفنی با راد گالری"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
      >
        <FaPhoneAlt size={22} aria-hidden="true" />
      </a>

      <a
        href="https://instagram.com/rad_gallery_"
        target="_blank"
        rel="noopener noreferrer"
        className={`${styles.contactOption} ${styles.option4}`}
        aria-label="اینستاگرام راد گالری"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
      >
        <FaInstagram size={22} aria-hidden="true" />
      </a>
    </div>
  );
};

export default ContactButton;
