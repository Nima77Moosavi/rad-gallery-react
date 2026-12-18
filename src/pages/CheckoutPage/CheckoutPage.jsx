import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FiCreditCard } from "react-icons/fi";
import axiosInstance from "../../utils/axiosInstance";
import styles from "./CheckoutPage.module.css";

const CheckoutPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [profileComplete, setProfileComplete] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchCheckoutData = async () => {
      setLoading(true);
      setProfileLoading(true);

      const [addressesResult, profileResult] = await Promise.allSettled([
        axiosInstance.get("/api/store/shipping-addresses/"),
        axiosInstance.get("/api/store/customer/me/"),
      ]);

      if (!isMounted) return;

      if (addressesResult.status === "fulfilled") {
        const data = addressesResult.value.data;
        setAddresses(Array.isArray(data) ? data : []);
      } else {
        console.error("Failed to load addresses:", addressesResult.reason);
        setError("خطا در بارگذاری آدرس‌ها");
      }

      if (profileResult.status === "fulfilled") {
        const profile = profileResult.value.data || {};
        const requiredFields = [
          profile.first_name,
          profile.last_name,
          profile.birth_date,
          profile.gender,
          profile.user_phone,
        ];
        setProfileComplete(
          requiredFields.every((value) => String(value || "").trim() !== "")
        );
      } else {
        console.error("Failed to load customer profile:", profileResult.reason);
        setProfileComplete(false);
        setError((prev) => prev || "خطا در بررسی اطلاعات کاربری");
      }

      setLoading(false);
      setProfileLoading(false);
    };

    fetchCheckoutData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!profileComplete) {
      setError("برای ثبت سفارش ابتدا اطلاعات کاربری خود را کامل کنید");
      return;
    }

    if (!selectedAddressId) {
      setError("لطفاً یک آدرس انتخاب کنید");
      return;
    }

    try {
      setLoading(true);

      // 🔹 Call the combined endpoint that creates order + payment
      const { data } = await axiosInstance.post("/api/store/orders/create-pay/", {
        shipping_address_id: selectedAddressId,
      });

      // 🔹 Redirect to ZarinPal gateway
      window.location.href = data.pay_url;
    } catch (err) {
      console.error("Checkout error:", err);
      setError(
        err.response?.data?.error ||
          "خطا در شروع فرآیند پرداخت. لطفاً دوباره تلاش کنید."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.checkoutPage}>
      <header className={styles.pageHeader}>
        <div className={styles.pageTitleRow}>
          <span className={styles.pageIcon} aria-hidden="true">
            <FiCreditCard />
          </span>
          <div>
            <span className={styles.pageKicker}>پنل کاربری</span>
            <h2>تأیید نهایی سفارش</h2>
          </div>
        </div>
        <p className={styles.pageDescription}>
          آدرس ارسال را انتخاب کنید و پرداخت سفارش را نهایی کنید.
        </p>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {!profileLoading && !profileComplete && (
        <div className={styles.profileWarning} role="alert">
          <p>
            برای ثبت سفارش، تکمیل اطلاعات کاربری (نام، نام خانوادگی، تاریخ تولد
            و جنسیت) الزامی است.
          </p>
          <Link
            to="/user-panel/account-info"
            className={styles.profileLink}
          >
            تکمیل اطلاعات کاربری
          </Link>
        </div>
      )}

      <div className={styles.addressHeader}>
        <h3>انتخاب آدرس ارسال</h3>
        <Link to="/user-panel/addresses" className={styles.addAddressButton}>
          + افزودن آدرس جدید
        </Link>
      </div>

      <form onSubmit={handleSubmit}>
        {addresses.length === 0 ? (
          <div className={styles.noAddress}>
            <p>هیچ آدرسی ثبت نشده است</p>
            <Link to="/user-panel/addresses" className={styles.primaryButton}>
              ثبت آدرس جدید
            </Link>
          </div>
        ) : (
          <ul className={styles.addressList}>
            {addresses.map((addr) => (
              <li
                key={addr.id}
                className={`${styles.addressItem} ${
                  selectedAddressId === addr.id
                    ? styles.addressItemSelected
                    : ""
                }`}
              >
                <label>
                  <input
                    type="radio"
                    name="selectedAddress"
                    value={addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                    checked={selectedAddressId === addr.id}
                  />
                  <div className={styles.addressDetails}>
                    <span className={styles.addressText}>
                      {[addr.state, addr.city]
                        .filter(Boolean)
                        .join("، ") || "آدرس ارسال"}
                      <small>{addr.address}</small>
                    </span>
                    {addr.postal_code && (
                      <span className={styles.postalCode}>
                        کد پستی: {addr.postal_code}
                      </span>
                    )}
                  </div>
                </label>
              </li>
            ))}
          </ul>
        )}

        {addresses.length > 0 && (
          <button
            type="submit"
            disabled={
              loading ||
              profileLoading ||
              !profileComplete ||
              !selectedAddressId
            }
            className={styles.submitButton}
          >
            {loading ? "در حال انتقال به درگاه…" : "پرداخت و ثبت سفارش"}
          </button>
        )}
      </form>
    </div>
  );
};

export default CheckoutPage;
