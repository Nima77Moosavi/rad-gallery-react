import React, { useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiPlus,
} from "react-icons/fi";
import axiosInstance from "../../utils/axiosInstance";
import { normalizeDigits } from "../../utils/phone";
import {
  IRAN_PROVINCES,
  getCitiesByProvince,
} from "../../data/iranProvinces";
import styles from "./AddressForm.module.css";

const EMPTY_FORM = {
  state: "",
  city: "",
  address: "",
  postalCode: "",
};

const AddressForm = ({ onAddressAdded }) => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const validate = () => {
    const errors = {};

    if (!formData.state.trim()) {
      errors.state = "استان را وارد کنید";
    }
    if (!formData.city.trim()) {
      errors.city = "شهر را وارد کنید";
    }
    if (!formData.address.trim()) {
      errors.address = "آدرس کامل را وارد کنید";
    }
    if (!formData.postalCode) {
      errors.postalCode = "کد پستی را وارد کنید";
    } else if (!/^\d{10}$/.test(formData.postalCode)) {
      errors.postalCode = "کد پستی باید ۱۰ رقم باشد";
    }

    return errors;
  };

  const availableCities = getCitiesByProvince(formData.state);

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValue =
      name === "postalCode"
        ? normalizeDigits(value).replace(/\D/g, "").slice(0, 10)
        : value;

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
      ...(name === "state" ? { city: "" } : {}),
    }));
    setFieldErrors((prev) => ({
      ...prev,
      [name]: "",
      ...(name === "state" ? { city: "" } : {}),
    }));
    setError("");
    setSuccessMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError("لطفاً خطاهای فرم را برطرف کنید.");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        state: formData.state.trim(),
        city: formData.city.trim(),
        address: formData.address.trim(),
        postal_code: formData.postalCode,
      };
      const response = await axiosInstance.post(
        "/api/store/shipping-addresses/",
        payload
      );

      if (onAddressAdded) {
        onAddressAdded(response.data);
      }

      setFormData(EMPTY_FORM);
      setFieldErrors({});
      setSuccessMessage("آدرس جدید با موفقیت ثبت شد.");
    } catch (err) {
      console.error("Error adding address:", err);
      setError("خطا در افزودن آدرس. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      className={styles.addressForm}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className={styles.formHeader}>
        <div className={styles.titleRow}>
          <span className={styles.titleIcon} aria-hidden="true">
            <FiPlus />
          </span>
          <div>
            <span className={styles.kicker}>ثبت آدرس ارسال</span>
            <h3>افزودن آدرس جدید</h3>
          </div>
        </div>
      </div>

      {error && (
        <div className={styles.error} role="alert">
          <FiAlertCircle aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className={styles.success} role="status">
          <FiCheckCircle aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className={styles.formGrid}>
        <div className={styles.formGroup}>
          <label htmlFor="address-state">
            استان <span className={styles.required}>*</span>
          </label>
          <select
            id="address-state"
            name="state"
            value={formData.state}
            onChange={handleChange}
            disabled={loading}
            className={fieldErrors.state ? styles.inputError : ""}
          >
            <option value="">انتخاب استان</option>
            {IRAN_PROVINCES.map((province) => (
              <option key={province.name} value={province.name}>
                {province.name}
              </option>
            ))}
          </select>
          {fieldErrors.state && (
            <span className={styles.errorMessage}>{fieldErrors.state}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="address-city">
            شهر <span className={styles.required}>*</span>
          </label>
          <select
            id="address-city"
            name="city"
            value={formData.city}
            onChange={handleChange}
            disabled={loading || !formData.state}
            className={fieldErrors.city ? styles.inputError : ""}
          >
            <option value="">
              {formData.state ? "انتخاب شهر" : "ابتدا استان را انتخاب کنید"}
            </option>
            {availableCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          {fieldErrors.city && (
            <span className={styles.errorMessage}>{fieldErrors.city}</span>
          )}
        </div>

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label htmlFor="address-text">
            آدرس کامل <span className={styles.required}>*</span>
          </label>
          <textarea
            id="address-text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="خیابان، کوچه، پلاک، واحد"
            rows="3"
            disabled={loading}
            className={fieldErrors.address ? styles.inputError : ""}
          />
          {fieldErrors.address && (
            <span className={styles.errorMessage}>{fieldErrors.address}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="address-postal-code">
            کد پستی <span className={styles.required}>*</span>
          </label>
          <input
            id="address-postal-code"
            type="text"
            inputMode="numeric"
            name="postalCode"
            value={formData.postalCode}
            onChange={handleChange}
            placeholder="۱۰ رقم"
            maxLength={10}
            disabled={loading}
            className={fieldErrors.postalCode ? styles.inputError : ""}
          />
          {fieldErrors.postalCode && (
            <span className={styles.errorMessage}>
              {fieldErrors.postalCode}
            </span>
          )}
        </div>
      </div>

      <button type="submit" className={styles.submitButton} disabled={loading}>
        {loading ? "در حال افزودن..." : "افزودن آدرس"}
      </button>
    </form>
  );
};

export default AddressForm;
