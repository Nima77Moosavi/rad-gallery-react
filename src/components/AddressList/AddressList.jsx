import React, { useEffect, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiMapPin,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import axiosInstance from "../../utils/axiosInstance";
import styles from "./AddressList.module.css";

const AddressList = ({ refresh }) => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchAddresses = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await axiosInstance.get(
          "/api/store/shipping-addresses/"
        );
        if (!isMounted) return;
        setAddresses(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        console.error("Error fetching addresses:", err);
        if (isMounted) {
          setError("خطا در بارگذاری آدرس‌ها. لطفاً دوباره تلاش کنید.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAddresses();

    return () => {
      isMounted = false;
    };
  }, [refresh, reloadKey]);

  const handleConfirmDelete = async () => {
    if (!addressToDelete || deletingId) return;

    const id = addressToDelete.id;
    setDeletingId(id);
    setError("");
    setSuccessMessage("");

    try {
      await axiosInstance.delete(`/api/store/shipping-addresses/${id}/`);
      setAddresses((current) =>
        current.filter((address) => address.id !== id)
      );
      setSuccessMessage("آدرس با موفقیت حذف شد.");
      setAddressToDelete(null);
    } catch (err) {
      if (err.response?.status === 404) {
        setAddresses((current) =>
          current.filter((address) => address.id !== id)
        );
        setSuccessMessage("آدرس با موفقیت حذف شد.");
        setAddressToDelete(null);
      } else {
        console.error("Error deleting address:", err);
        setError("خطا در حذف آدرس. لطفاً دوباره تلاش کنید.");
        setAddressToDelete(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={styles.addressList}>
      <div className={styles.listHeader}>
        <div className={styles.titleRow}>
          <span className={styles.titleIcon} aria-hidden="true">
            <FiMapPin />
          </span>
          <div>
            <span className={styles.kicker}>پنل کاربری</span>
            <h2>آدرس‌های من</h2>
          </div>
        </div>

        {!loading && addresses.length > 0 && (
          <span className={styles.countBadge}>
            {addresses.length.toLocaleString("fa-IR")} آدرس
          </span>
        )}
      </div>

      {successMessage && (
        <div className={styles.success} role="status">
          <FiCheckCircle aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className={styles.error} role="alert">
          <FiAlertCircle aria-hidden="true" />
          <span>{error}</span>
          {!loading && (
            <button
              type="button"
              className={styles.retryButton}
              onClick={() => setReloadKey((key) => key + 1)}
            >
              <FiRefreshCw aria-hidden="true" />
              تلاش دوباره
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className={styles.loading} aria-live="polite">
          <span className={styles.loader} aria-hidden="true" />
          <span>در حال بارگذاری آدرس‌ها...</span>
        </div>
      ) : addresses.length === 0 ? (
        <div className={styles.emptyMessage}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <FiMapPin />
          </span>
          <h3>هنوز آدرسی ثبت نکرده‌اید</h3>
          <p>
            برای ارسال سفارش‌ها، اولین آدرس خود را از فرم پایین صفحه اضافه کنید.
          </p>
        </div>
      ) : (
        <ul className={styles.addressesGrid}>
          {addresses.map((address) => (
            <li key={address.id} className={styles.addressItem}>
              <div className={styles.addressHeader}>
                <span className={styles.addressIcon} aria-hidden="true">
                  <FiMapPin />
                </span>
                <div className={styles.addressLocation}>
                  <strong>
                    {[address.state, address.city]
                      .filter(Boolean)
                      .join("، ") || "آدرس ارسال"}
                  </strong>
                  <span>آدرس ارسال سفارش</span>
                </div>
              </div>

              <p className={styles.addressText}>
                {address.address || "—"}
              </p>

              <div className={styles.addressFooter}>
                <span className={styles.postalCode}>
                  کد پستی: {address.postal_code || "—"}
                </span>
                <button
                  type="button"
                  className={styles.deleteButton}
                  onClick={() => setAddressToDelete(address)}
                  disabled={deletingId === address.id}
                >
                  <FiTrash2 aria-hidden="true" />
                  {deletingId === address.id
                    ? "در حال حذف..."
                    : "حذف آدرس"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {addressToDelete && (
        <div
          className={styles.modalOverlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-address-title"
          onClick={(event) => {
            if (event.target === event.currentTarget && !deletingId) {
              setAddressToDelete(null);
            }
          }}
        >
          <div className={styles.modalCard}>
            <span className={styles.modalIcon} aria-hidden="true">
              <FiTrash2 />
            </span>
            <h3 id="delete-address-title">حذف آدرس</h3>
            <p>
              آیا از حذف آدرس
              <strong>
                {" "}
                {[addressToDelete.state, addressToDelete.city]
                  .filter(Boolean)
                  .join("، ")}
              </strong>{" "}
              مطمئن هستید؟ این عملیات قابل بازگشت نیست.
            </p>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancel}
                onClick={() => setAddressToDelete(null)}
                disabled={Boolean(deletingId)}
              >
                انصراف
              </button>
              <button
                type="button"
                className={styles.modalConfirm}
                onClick={handleConfirmDelete}
                disabled={Boolean(deletingId)}
              >
                {deletingId ? "در حال حذف..." : "حذف آدرس"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddressList;
