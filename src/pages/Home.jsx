import React from "react";
import Header from "../components/Header/Header";
import Collections from "../components/Collections/Collections";
import Bestsellers from "../components/Bestsellers/Bestsellers";
import DailyOffers from "../components/DailyOffers/DailyOffers";
import NewArrivals from "../components/NewArrivals/NewArrivals";
import Footer from "../components/Footer/Footer";
import styles from "./Home.module.css";
import FooterMenu from "../components/FooterMenu/FooterMenu";
import BannerSlider from "../components/BannerSlider/BannerSlider";

const Home = () => {
  return (
    <div className={styles.home}>
      <Header />
      <BannerSlider />

      <div className={styles.content}>
        <Collections />
        <Bestsellers />
        <DailyOffers />
        <NewArrivals />
      </div>
      {/* <FeaturesLine /> */}
      <Footer />
    </div>
  );
};

export default Home;
