import React from "react";
import { Link } from "react-router-dom";
import styles from "./Footer.module.css";

import { BsChatTextFill } from "react-icons/bs";
import { IoCallSharp } from "react-icons/io5";
import { AiFillInstagram } from "react-icons/ai";
import { RiWhatsappFill } from "react-icons/ri";
import EnamadSeal from "../EnamadSeal/EnamadSeal";
import { localArticleSummaries } from "../../data/articleSummaries";

// تابع تبدیل اعداد انگلیسی به فارسی
const toPersianNumber = (num) => {
  const persianNumbers = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return num.toString().replace(/\d/g, (x) => persianNumbers[x]);
};

const Footer = () => {
  const topArticles = [...localArticleSummaries]
    .sort(
      (a, b) =>
        new Date(b.publishedAt || 0).getTime() -
        new Date(a.publishedAt || 0).getTime()
    )
    .slice(0, 3);

  return (
    <footer className={styles.container}>
      <div className={styles.adresses}>
        <h2 className={styles.title}>آدرس حضوری</h2>
        <p>کارگاه تولیدی: اصفهان، شهرک نگین، خیابان صدر شمالی، خیابان معرفت، خیابان اندیشه</p>
      </div>

      <div className={styles.contactUs}>
        <h2 className={styles.title}>تماس با ما</h2>
        <p>شماره تماس: {toPersianNumber("09174189802")}</p>
      </div>

      <nav className={styles.acricles} aria-labelledby="footer-articles-title">
        <h2 id="footer-articles-title" className={styles.title}>
          مقالات برتر
        </h2>
        <ul className={styles.articleList}>
          {topArticles.map((article) => (
            <li key={article.id}>
              <Link to={`/blog/${article.id}`} className={styles.articleLink}>
                {article.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.socials}>
        <h2 className={styles.title}>راه‌های ارتباطی</h2>
        <a
          href="https://eitaa.com/radgallery"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.socialLink}
          aria-label="ایتا راد گالری"
        >
          <BsChatTextFill className={styles.icon} aria-hidden="true" />
        </a>
        <a
          href="tel:+989174189802"
          className={styles.socialLink}
          aria-label="تماس تلفنی با راد گالری"
        >
          <IoCallSharp className={styles.icon} aria-hidden="true" />
        </a>
        <a
          href="https://instagram.com/rad_gallery_"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.socialLink}
          aria-label="اینستاگرام راد گالری"
        >
          <AiFillInstagram className={styles.icon} aria-hidden="true" />
        </a>
        <a
          href="https://wa.me/989174189802"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.socialLink}
          aria-label="واتساپ راد گالری"
        >
          <RiWhatsappFill className={styles.icon} aria-hidden="true" />
        </a>
      </div>

      <div className={styles.enamadWrapper}>
        <EnamadSeal />
      </div>
    </footer>
  );
};

export default Footer;
