import React from "react";
import Header from "../components/Header/Header";
import Highlights from "../components/Highlights/Highlights"; // Import the Highlights component
import Collections from "../components/Collections/Collections";
import Bestsellers from "../components/Bestsellers/Bestsellers";
import DailyOffers from "../components/DailyOffers/DailyOffers";
import NewArrivals from "../components/NewArrivals/NewArrivals";
import Footer from "../components/Footer/Footer";
import HomePageHeader from "../components/HomePageHeader/HomePageHeader";
import styles from "./Home.module.css";
import FooterMenu from "../components/FooterMenu/FooterMenu";
import Banner from "../components/Banner/Banner";
import BannerSlider from "../components/BannerSlider/BannerSlider";
import FeaturesLine from "../components/FeaturesLine/FeaturesLine";

const Home = () => {
  return (
    <div className={styles.home}>
      <Header />
      <BannerSlider />

      <div className={styles.content}>
        <Highlights />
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
