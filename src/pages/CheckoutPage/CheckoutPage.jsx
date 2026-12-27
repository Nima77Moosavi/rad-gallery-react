import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiCreditCard, FiPercent } from "react-icons/fi";
import axiosInstance from "../../utils/axiosInstance";
import {
  TOROBPAY_DEFAULT_DESCRIPTION,
  TOROBPAY_DEFAULT_TITLE,
  createTorobPayPayment,
  getCartPayableAmount,
  getTorobPayCreateErrorMessage,
  getTorobPayEligibility,
  getTorobPayRedirectUrl,
  saveTorobPayPendingPayment,
} from "../../utils/torobpay";
import styles from "./CheckoutPage.module.css";

const formatPrice = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("fa-IR") : "۰";
};

const CheckoutPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [cartError, setCartError] = useState("");
  const [profileComplete, setProfileComplete] = useState(false);
  const [customerNameComplete, setCustomerNameComplete] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState("zarinpal");
  const [torobPayEligibility, setTorobPayEligibility] = useState(null);
  const submittingRef = useRef(false);

  const cartAmount = getCartPayableAmount(cart);
  const hasCartItems =
    Array.isArray(cart?.items) && cart.items.length > 0;
  const cartEmpty = !loading && !cartError && cart !== null && !hasCartItems;
  const torobPayEligible = torobPayEligibility?.eligible === true;
  const selectedPaymentMethod =
    paymentMethod === "torobpay" && torobPayEligible
      ? "torobpay"
      : "zarinpal";

  useEffect(() => {
    let isMounted = true;

    const fetchCheckoutData = async () => {
      setLoading(true);
      setProfileLoading(true);
      setCartError("");

      const [addressesResult, profileResult, cartResult] =
        await Promise.allSettled([
          axiosInstance.get("/api/store/shipping-addresses/"),
          axiosInstance.get("/api/store/customer/me/"),
          axiosInstance.get("/api/store/cart/"),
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
        setCustomerNameComplete(
          String(profile.first_name || "").trim() !== "" &&
            String(profile.last_name || "").trim() !== ""
        );
      } else {
        console.error("Failed to load customer profile:", profileResult.reason);
        setProfileComplete(false);
        setCustomerNameComplete(false);
        setError((prev) => prev || "خطا در بررسی اطلاعات کاربری");
      }

      let amountToCheck = 0;
      if (cartResult.status === "fulfilled") {
        const cartData = cartResult.value.data;
        setCart(cartData);
        amountToCheck = getCartPayableAmount(cartData);
      } else {
        console.error("Failed to load cart:", cartResult.reason);
        setCartError("خطا در بارگذاری سبد خرید");
      }

      setLoading(false);
      setProfileLoading(false);

      if (!isMounted || amountToCheck <= 0) {
        setTorobPayEligibility(null);
        return;
      }

      try {
        const eligibility = await getTorobPayEligibility(amountToCheck);
        if (!isMounted) return;
        setTorobPayEligibility(eligibility?.eligible ? eligibility : null);
      } catch (err) {
        if (!isMounted) return;
        console.error("TorobPay eligibility check failed:", err);
        setTorobPayEligibility(null);
      }
    };

    fetchCheckoutData();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        submittingRef.current = false;
        setSubmitting(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setError("");

    if (!profileComplete) {
      setError("برای ثبت سفارش ابتدا اطلاعات کاربری خود را کامل کنید");
      return;
    }

    if (!selectedAddressId) {
      setError("لطفاً یک آدرس انتخاب کنید");
      return;
    }

    if (cartError || !cart || !hasCartItems) {
      setError("سبد خرید شما خالی است");
      return;
    }

    if (selectedPaymentMethod === "torobpay") {
      if (!torobPayEligible) {
        setError(
          "پرداخت اقساطی ترب پی در حال حاضر برای این سفارش در دسترس نیست."
        );
        return;
      }

      if (!customerNameComplete) {
        setError(
          "برای پرداخت اقساطی ترب پی، نام و نام خانوادگی خود را در اطلاعات حساب تکمیل کنید."
        );
        return;
      }
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      if (selectedPaymentMethod === "torobpay") {
        const data = await createTorobPayPayment(selectedAddressId);
        const payUrl = getTorobPayRedirectUrl(data);

        if (!payUrl) {
          console.error(
            "TorobPay create-pay response is missing a payment URL:",
            data
          );
          setError(
            "آدرس صفحه پرداخت دریافت نشد. لطفاً دوباره تلاش کنید یا روش پرداخت دیگری را انتخاب کنید."
          );
          submittingRef.current = false;
          setSubmitting(false);
          return;
        }

        saveTorobPayPendingPayment({
          paymentId: data?.payment_id,
          orderId: data?.order_id,
          amount: torobPayEligibility?.amount ?? cartAmount,
        });

        window.location.href = payUrl;
        return;
      }

      const { data } = await axiosInstance.post(
        "/api/store/orders/create-pay/",
        {
          shipping_address_id: selectedAddressId,
        }
      );

      if (!data?.pay_url) {
        console.error(
          "Zarinpal create-pay response is missing pay_url:",
          data
        );
        setError(
          "آدرس درگاه پرداخت دریافت نشد. لطفاً دوباره تلاش کنید."
        );
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }

      window.location.href = data.pay_url;
    } catch (err) {
      console.error("Checkout error:", err);

      if (selectedPaymentMethod === "torobpay") {
        setError(getTorobPayCreateErrorMessage(err));
      } else {
        setError(
          err.response?.data?.error ||
            "خطا در شروع فرآیند پرداخت. لطفاً دوباره تلاش کنید."
        );
      }
      submittingRef.current = false;
      setSubmitting(false);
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
          آدرس ارسال و روش پرداخت را انتخاب کنید و سفارش را نهایی کنید.
        </p>
      </header>

      {(error || cartError) && (
        <p className={styles.error} role="alert">
          {error || cartError}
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
                    disabled={submitting}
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

        {addresses.length > 0 && !cartError && (
          cartEmpty ? (
            <div className={styles.noAddress}>
              <p>سبد خرید شما خالی است</p>
              <Link to="/shop" className={styles.primaryButton}>
                مشاهده محصولات
              </Link>
            </div>
          ) : (
            <>
              <section
                className={styles.paymentSection}
                aria-labelledby="payment-method-heading"
              >
                <div className={styles.paymentHeader}>
                  <h3 id="payment-method-heading">روش پرداخت</h3>
                  {cartAmount > 0 && (
                    <span className={styles.payableAmount}>
                      مبلغ قابل پرداخت: {formatPrice(cartAmount)} تومان
                    </span>
                  )}
                </div>

                <div
                  className={styles.paymentOptions}
                  role="radiogroup"
                  aria-labelledby="payment-method-heading"
                >
                  <label
                    className={`${styles.paymentOption} ${
                      selectedPaymentMethod === "zarinpal"
                        ? styles.paymentOptionSelected
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="zarinpal"
                      checked={selectedPaymentMethod === "zarinpal"}
                      onChange={() => handlePaymentMethodChange("zarinpal")}
                      disabled={submitting}
                    />
                    <span
                      className={styles.paymentOptionIcon}
                      aria-hidden="true"
                    >
                      <FiCreditCard />
                    </span>
                    <span className={styles.paymentOptionInfo}>
                      <span className={styles.paymentOptionTitle}>
                        پرداخت آنلاین
                      </span>
                      <span className={styles.paymentOptionDescription}>
                        پرداخت از طریق درگاه بانکی (زرین‌پال)
                      </span>
                    </span>
                  </label>

                  {torobPayEligible && (
                    <label
                      className={`${styles.paymentOption} ${
                        selectedPaymentMethod === "torobpay"
                          ? styles.paymentOptionSelected
                          : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="torobpay"
                        checked={selectedPaymentMethod === "torobpay"}
                        onChange={() => handlePaymentMethodChange("torobpay")}
                        disabled={submitting}
                      />
                      <span
                        className={`${styles.paymentOptionIcon} ${styles.torobPayIcon}`}
                        aria-hidden="true"
                      >
                        <FiPercent />
                      </span>
                      <span className={styles.paymentOptionInfo}>
                        <span className={styles.paymentOptionTitle}>
                          {torobPayEligibility?.title_message ||
                            TOROBPAY_DEFAULT_TITLE}
                        </span>
                        <span className={styles.paymentOptionDescription}>
                          {torobPayEligibility?.description ||
                            TOROBPAY_DEFAULT_DESCRIPTION}
                        </span>
                      </span>
                    </label>
                  )}
                </div>

                {torobPayEligible && !customerNameComplete && (
                  <p className={styles.paymentHint}>
                    برای استفاده از پرداخت اقساطی ترب پی، نام و نام خانوادگی
                    خود را در{" "}
                    <Link to="/user-panel/account-info">
                      اطلاعات حساب
                    </Link>{" "}
                    تکمیل کنید.
                  </p>
                )}
              </section>

              <button
                type="submit"
                disabled={
                  submitting ||
                  loading ||
                  profileLoading ||
                  !profileComplete ||
                  !selectedAddressId ||
                  !hasCartItems
                }
                className={styles.submitButton}
              >
                {submitting
                  ? "در حال انتقال به درگاه…"
                  : selectedPaymentMethod === "torobpay"
                  ? "پرداخت اقساطی و ثبت سفارش"
                  : "پرداخت و ثبت سفارش"}
              </button>
            </>
          )
        )}
      </form>
    </div>
  );
};

export default CheckoutPage;
