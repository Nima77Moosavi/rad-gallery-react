import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiXCircle,
} from "react-icons/fi";
import Header from "../../components/Header/Header";
import { API_URL } from "../../config";
import {
  clearTorobPayPendingPayment,
  getTorobPayPaymentStatus,
} from "../../utils/torobpay";
import styles from "./PaymentResult.module.css";

const STATUS_RETRY_DELAY_MS = 3000;

const formatNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("fa-IR") : "";
};

const refreshPostPaymentState = () => {
  clearTorobPayPendingPayment();

  try {
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };
    Promise.allSettled([
      fetch(`${API_URL}api/store/cart/`, { headers, cache: "no-store" }),
      fetch(`${API_URL}api/store/orders/`, { headers, cache: "no-store" }),
    ]);
  } catch (error) {
    console.warn("Could not refresh post-payment storefront data:", error);
  }
};

const PaymentResult = () => {
  const [searchParams] = useSearchParams();
  const paymentId = (searchParams.get("payment_id") || "").trim();
  const orderIdParam = (searchParams.get("order_id") || "").trim();
  const statusHint = (searchParams.get("status") || "").trim().toLowerCase();
  const errorHint = (searchParams.get("error") || "").trim();

  const [view, setView] = useState({ type: "loading", payment: null });
  const [manualCheckCount, setManualCheckCount] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const autoRetryUsedRef = useRef(false);

  useEffect(() => {
    autoRetryUsedRef.current = false;
  }, [paymentId]);

  useEffect(() => {
    if (errorHint) {
      console.warn("TorobPay result error:", errorHint);
    }
  }, [errorHint]);

  useEffect(() => {
    if (!paymentId) {
      if (statusHint === "success") {
        clearTorobPayPendingPayment();
        setView({
          type: "success",
          payment: null,
          unconfirmed: true,
          orderIdHint: orderIdParam,
        });
      } else if (statusHint === "failed") {
        clearTorobPayPendingPayment();
        setView({
          type: "failed",
          payment: null,
          unconfirmed: true,
          orderIdHint: orderIdParam,
        });
      } else {
        setView({ type: "unknown", payment: null });
      }
      return undefined;
    }

    let cancelled = false;
    let retryTimer = null;

    const checkStatus = async (isAutoRetry = false) => {
      if (cancelled) return;
      setIsChecking(true);

      try {
        const payment = await getTorobPayPaymentStatus(paymentId);
        if (cancelled) return;

        const status = payment?.status;

        if (status === "paid" || status === "settled") {
          refreshPostPaymentState();
          setView({ type: "success", payment });
          return;
        }

        if (status === "failed" || status === "canceled") {
          console.warn("TorobPay payment was not completed:", {
            paymentId,
            orderId: payment?.order_id,
            status,
            providerError: errorHint || undefined,
          });
          clearTorobPayPendingPayment();
          setView({ type: "failed", payment });
          return;
        }

        if (status === "pending") {
          if (!isAutoRetry && !autoRetryUsedRef.current) {
            autoRetryUsedRef.current = true;
            setView({ type: "processing", payment, retried: false });
            retryTimer = window.setTimeout(() => {
              retryTimer = null;
              checkStatus(true);
            }, STATUS_RETRY_DELAY_MS);
          } else {
            setView({ type: "processing", payment, retried: true });
          }
          return;
        }

        console.warn("Unknown TorobPay payment status:", payment);
        setView({ type: "unknown", payment: null });
      } catch (error) {
        if (cancelled) return;
        console.error("Could not load TorobPay payment status:", error);

        if (error?.status === 404) {
          setView({ type: "not-found", payment: null });
        } else {
          setView({ type: "error", payment: null });
        }
      } finally {
        if (!cancelled) setIsChecking(false);
      }
    };

    checkStatus(false);

    return () => {
      cancelled = true;
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
    };
  }, [paymentId, statusHint, orderIdParam, errorHint, manualCheckCount]);

  const orderId = view.payment?.order_id ?? orderIdParam;
  const amount = view.payment?.amount;

  const handleManualRetry = () => {
    setManualCheckCount((count) => count + 1);
  };

  const renderActions = () => (
    <div className={styles.actions}>
      <Link to="/user-panel/orders" className={styles.primaryButton}>
        مشاهده سفارش‌ها
      </Link>
      <Link to="/" className={styles.secondaryButton}>
        بازگشت به فروشگاه
      </Link>
    </div>
  );

  const renderContent = () => {
    switch (view.type) {
      case "loading":
        return (
          <>
            <div className={styles.spinner} aria-hidden="true" />
            <h1 className={styles.title}>در حال بررسی وضعیت پرداخت</h1>
            <p className={styles.description}>
              لطفاً چند لحظه صبر کنید…
            </p>
          </>
        );

      case "processing":
        return (
          <>
            <div className={styles.spinner} aria-hidden="true" />
            <h1 className={styles.title}>پرداخت در حال پردازش است</h1>
            <p className={styles.description}>
              در حال دریافت تأیید نهایی پرداخت از ترب پی هستیم. لطفاً این صفحه
              را نبندید و چند لحظه صبر کنید…
            </p>
            {view.retried && (
              <>
                <p className={styles.helperText}>
                  پرداخت هنوز در حال پردازش است. اگر مبلغ از حساب شما کسر شده
                  باشد، ممکن است تأیید نهایی کمی زمان ببرد. می‌توانید وضعیت را
                  دوباره بررسی کنید یا بعداً از بخش سفارش‌ها مطلع شوید.
                </p>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={handleManualRetry}
                    disabled={isChecking}
                  >
                    <FiRefreshCw aria-hidden="true" />
                    {isChecking ? "در حال بررسی..." : "بررسی مجدد وضعیت"}
                  </button>
                  <Link
                    to="/user-panel/orders"
                    className={styles.secondaryButton}
                  >
                    مشاهده سفارش‌ها
                  </Link>
                </div>
              </>
            )}
          </>
        );

      case "success":
        return (
          <>
            <span
              className={`${styles.statusIcon} ${styles.successIcon}`}
              aria-hidden="true"
            >
              <FiCheckCircle />
            </span>
            <h1 className={styles.title}>
              {view.unconfirmed
                ? "نتیجه پرداخت"
                : "پرداخت با موفقیت انجام شد"}
            </h1>
            <p className={styles.description}>
              {view.unconfirmed
                ? "نتیجه پرداخت موفق گزارش شده است. برای اطمینان از وضعیت نهایی، سفارش‌های خود را بررسی کنید."
                : "پرداخت شما با موفقیت تأیید شد و سفارش شما ثبت گردید."}
            </p>
            <dl className={styles.details}>
              {orderId && (
                <div className={styles.detailRow}>
                  <dt>شماره سفارش</dt>
                  <dd>{formatNumber(orderId)}</dd>
                </div>
              )}
              {amount > 0 && (
                <div className={styles.detailRow}>
                  <dt>مبلغ پرداختی</dt>
                  <dd>{formatNumber(amount)} تومان</dd>
                </div>
              )}
            </dl>
            {renderActions()}
          </>
        );

      case "failed": {
        const wasCanceled = view.payment?.status === "canceled";
        return (
          <>
            <span
              className={`${styles.statusIcon} ${styles.failedIcon}`}
              aria-hidden="true"
            >
              <FiXCircle />
            </span>
            <h1 className={styles.title}>پرداخت ناموفق بود</h1>
            <p className={styles.description}>
              {wasCanceled
                ? "این پرداخت لغو شد و سفارش شما نهایی نشد. می‌توانید دوباره تلاش کنید."
                : "پرداخت شما انجام نشد یا تأیید نشد. اگر مبلغی از حساب شما کسر شده باشد، طبق رویه بانکی به حساب شما بازمی‌گردد."}
            </p>
            <dl className={styles.details}>
              {orderId && (
                <div className={styles.detailRow}>
                  <dt>شماره سفارش</dt>
                  <dd>{formatNumber(orderId)}</dd>
                </div>
              )}
            </dl>
            <div className={styles.actions}>
              <Link
                to="/user-panel/checkout"
                className={styles.primaryButton}
              >
                تلاش مجدد برای پرداخت
              </Link>
              <Link
                to="/user-panel/cart"
                className={styles.secondaryButton}
              >
                بازگشت به سبد خرید
              </Link>
            </div>
          </>
        );
      }

      case "not-found":
        return (
          <>
            <span
              className={`${styles.statusIcon} ${styles.neutralIcon}`}
              aria-hidden="true"
            >
              <FiAlertCircle />
            </span>
            <h1 className={styles.title}>پرداخت پیدا نشد</h1>
            <p className={styles.description}>
              اطلاعات این پرداخت یافت نشد. لطفاً وضعیت سفارش خود را از بخش
              سفارش‌ها بررسی کنید.
            </p>
            {renderActions()}
          </>
        );

      case "error":
        return (
          <>
            <span
              className={`${styles.statusIcon} ${styles.neutralIcon}`}
              aria-hidden="true"
            >
              <FiAlertCircle />
            </span>
            <h1 className={styles.title}>خطا در بررسی پرداخت</h1>
            <p className={styles.description}>
              ارتباط با سرور برقرار نشد و وضعیت پرداخت قابل بررسی نیست. لطفاً
              دوباره تلاش کنید.
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={handleManualRetry}
                disabled={isChecking}
              >
                <FiRefreshCw aria-hidden="true" />
                {isChecking ? "در حال بررسی..." : "تلاش مجدد"}
              </button>
              <Link to="/" className={styles.secondaryButton}>
                بازگشت به فروشگاه
              </Link>
            </div>
          </>
        );

      case "unknown":
      default:
        return (
          <>
            <span
              className={`${styles.statusIcon} ${styles.neutralIcon}`}
              aria-hidden="true"
            >
              <FiAlertCircle />
            </span>
            <h1 className={styles.title}>وضعیت پرداخت نامشخص است</h1>
            <p className={styles.description}>
              نتیجه پرداخت مشخص نیست. لطفاً وضعیت سفارش خود را از بخش سفارش‌ها
              بررسی کنید.
            </p>
            {renderActions()}
          </>
        );
    }
  };

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <section
          className={styles.card}
          aria-live="polite"
          aria-busy={view.type === "loading" || view.type === "processing"}
        >
          {renderContent()}
        </section>
      </main>
    </div>
  );
};

export default PaymentResult;
