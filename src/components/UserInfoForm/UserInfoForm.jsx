import React, { useEffect, useMemo, useState } from "react";
import styles from "./UserInfoForm.module.css";
import { FaMale, FaFemale } from "react-icons/fa";
import { FiUser } from "react-icons/fi";
import axiosInstance from "../../utils/axiosInstance";
import {
  getCurrentJalaliYear,
  getJalaliMonthLength,
  toGregorian,
  toJalali,
} from "../../utils/jalali";
import {
  isValidIranianMobile,
  normalizePhoneInput,
} from "../../utils/phone";

const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const START_YEAR = 1300;

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  phoneNumber: "",
  birthDay: "",
  birthMonth: "",
  birthYear: "",
  gender: "",
};

const EMPTY_TOUCHED = {
  firstName: false,
  lastName: false,
  phoneNumber: false,
  birthDay: false,
  birthMonth: false,
  birthYear: false,
  gender: false,
};

const ALL_TOUCHED = Object.fromEntries(
  Object.keys(EMPTY_TOUCHED).map((key) => [key, true])
);

const padNumber = (value) => String(value).padStart(2, "0");

const getValidationErrors = (formData) => {
  const errors = {};

  if (!formData.firstName.trim()) {
    errors.firstName = "نام را وارد کنید";
  }
  if (!formData.lastName.trim()) {
    errors.lastName = "نام خانوادگی را وارد کنید";
  }
  const normalizedPhone = normalizePhoneInput(formData.phoneNumber);
  if (!normalizedPhone) {
    errors.phoneNumber = "شماره موبایل را وارد کنید";
  } else if (!isValidIranianMobile(normalizedPhone)) {
    errors.phoneNumber = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود";
  }
  if (!formData.birthYear || !formData.birthMonth || !formData.birthDay) {
    errors.birthDate = "سال، ماه و روز تولد را انتخاب کنید";
  }
  if (!formData.gender) {
    errors.gender = "انتخاب جنسیت الزامی است";
  }

  return errors;
};

const UserInfoForm = () => {
  const currentYear = useMemo(() => getCurrentJalaliYear(), []);
  const yearsArray = useMemo(
    () =>
      Array.from(
        { length: currentYear - START_YEAR + 1 },
        (_, index) => currentYear - index
      ),
    [currentYear]
  );

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState(EMPTY_TOUCHED);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const errors = getValidationErrors(formData);
  const isBusy = loadingProfile || saving;

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        setLoadingProfile(true);
        const { data } = await axiosInstance.get(
          "/api/store/customer/me/"
        );
        if (!isMounted) return;

        let birthYear = "";
        let birthMonth = "";
        let birthDay = "";

        if (data.birth_date) {
          const [gy, gm, gd] = String(data.birth_date)
            .split("-")
            .map(Number);
          if (gy && gm && gd) {
            const jalali = toJalali(gy, gm, gd);
            birthYear = String(jalali.jy);
            birthMonth = String(jalali.jm);
            birthDay = String(jalali.jd);
          }
        }

        setFormData({
          firstName: data.first_name || "",
          lastName: data.last_name || "",
          phoneNumber: data.user_phone || "",
          birthYear,
          birthMonth,
          birthDay,
          gender:
            data.gender === "M"
              ? "male"
              : data.gender === "F"
              ? "female"
              : "",
        });
      } catch (err) {
        console.error("Failed to load customer profile:", err);
        if (isMounted) {
          setError("خطا در دریافت اطلاعات کاربری. لطفاً دوباره تلاش کنید.");
        }
      } finally {
        if (isMounted) setLoadingProfile(false);
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const daysInMonth = useMemo(
    () =>
      getJalaliMonthLength(
        Number(formData.birthYear) || 0,
        Number(formData.birthMonth) || 0
      ),
    [formData.birthYear, formData.birthMonth]
  );

  const daysArray = useMemo(
    () => Array.from({ length: daysInMonth }, (_, index) => index + 1),
    [daysInMonth]
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue =
      name === "phoneNumber" ? normalizePhoneInput(value) : value;
    setError("");
    setSuccess("");

    setFormData((prev) => {
      const next = { ...prev, [name]: nextValue };

      if (name === "birthMonth" || name === "birthYear") {
        const maxDays = getJalaliMonthLength(
          Number(next.birthYear) || 0,
          Number(next.birthMonth) || 0
        );
        if (next.birthDay && Number(next.birthDay) > maxDays) {
          next.birthDay = "";
        }
      }

      return next;
    });

    if (name === "gender") {
      setTouched((prev) => ({ ...prev, gender: true }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(ALL_TOUCHED);
    setError("");
    setSuccess("");

    const validationErrors = getValidationErrors(formData);
    if (Object.keys(validationErrors).length > 0) {
      setError("لطفاً فیلدهای الزامی را تکمیل کنید.");
      return;
    }

    const gregorian = toGregorian(
      Number(formData.birthYear),
      Number(formData.birthMonth),
      Number(formData.birthDay)
    );

    try {
      setSaving(true);
      await axiosInstance.patch("/api/store/customer/me/", {
        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        user_phone: normalizePhoneInput(formData.phoneNumber),
        birth_date: `${gregorian.gy}-${padNumber(
          gregorian.gm
        )}-${padNumber(gregorian.gd)}`,
        gender: formData.gender === "male" ? "M" : "F",
      });
      setSuccess("اطلاعات کاربری با موفقیت ذخیره شد.");
    } catch (err) {
      console.error("Failed to save customer profile:", err);
      const responseData = err.response?.data;
      let message = "خطا در ذخیره اطلاعات کاربری. لطفاً دوباره تلاش کنید.";
      if (responseData && typeof responseData === "object") {
        const firstError = Object.values(responseData).flat()[0];
        if (typeof firstError === "string") {
          message = firstError;
        }
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const birthDateTouched =
    touched.birthYear || touched.birthMonth || touched.birthDay;
  const birthDateError = Boolean(birthDateTouched && errors.birthDate);

  return (
    <div className={styles.formContainer}>
      <form className={styles.formWrapper} onSubmit={handleSubmit} noValidate>
        <header className={styles.formHeader}>
          <div className={styles.titleRow}>
            <span className={styles.titleIcon} aria-hidden="true">
              <FiUser />
            </span>
            <div>
              <span className={styles.kicker}>پنل کاربری</span>
              <h2 className={styles.title}>اطلاعات حساب</h2>
            </div>
          </div>
          <p className={styles.headerDescription}>
            اطلاعات کاربری خود را برای ثبت سفارش تکمیل و ویرایش کنید.
          </p>
        </header>

        {loadingProfile && (
          <p className={styles.infoMessage}>در حال بارگذاری اطلاعات کاربری...</p>
        )}
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className={styles.successMessage} role="status">
            {success}
          </p>
        )}

        <div className={styles.formGrid}>
          {/* نام */}
          <div className={styles.inputGroup}>
            <label htmlFor="firstName">
              نام <span className={styles.required}>*</span>
            </label>
            <input
              id="firstName"
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="نام"
              disabled={isBusy}
              className={
                touched.firstName && errors.firstName ? styles.error : ""
              }
            />
            {touched.firstName && errors.firstName && (
              <span className={styles.errorMessage}>{errors.firstName}</span>
            )}
          </div>

          {/* نام خانوادگی */}
          <div className={styles.inputGroup}>
            <label htmlFor="lastName">
              نام خانوادگی <span className={styles.required}>*</span>
            </label>
            <input
              id="lastName"
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="نام خانوادگی"
              disabled={isBusy}
              className={
                touched.lastName && errors.lastName ? styles.error : ""
              }
            />
            {touched.lastName && errors.lastName && (
              <span className={styles.errorMessage}>{errors.lastName}</span>
            )}
          </div>

          {/* شماره موبایل */}
          <div className={styles.inputGroup}>
            <label htmlFor="phoneNumber">
              شماره موبایل <span className={styles.required}>*</span>
            </label>
            <input
              id="phoneNumber"
              type="tel"
              inputMode="tel"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="مثلاً 09121234567"
              maxLength={11}
              disabled={isBusy}
              className={
                touched.phoneNumber && errors.phoneNumber ? styles.error : ""
              }
            />
            <span className={styles.fieldHint}>
              شماره موبایل ۱۱ رقمی با شروع ۰۹؛ ورود اعداد فارسی یا انگلیسی مجاز
              است.
            </span>
            {touched.phoneNumber && errors.phoneNumber && (
              <span className={styles.errorMessage}>{errors.phoneNumber}</span>
            )}
          </div>

          {/* جنسیت */}
          <div className={`${styles.inputGroup} ${styles.genderGroup}`}>
            <label>
              جنسیت <span className={styles.required}>*</span>
            </label>
            <div className={styles.genderFields}>
              <label className={styles.genderLabel}>
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  onChange={handleChange}
                  checked={formData.gender === "male"}
                  disabled={isBusy}
                  className={styles.genderInput}
                />
                <div
                  className={`${styles.genderOption} ${
                    formData.gender === "male" ? styles.selected : ""
                  } ${touched.gender && errors.gender ? styles.error : ""}`}
                >
                  <FaMale className={styles.genderIcon} />
                  <span>مرد</span>
                </div>
              </label>
              <label className={styles.genderLabel}>
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  onChange={handleChange}
                  checked={formData.gender === "female"}
                  disabled={isBusy}
                  className={styles.genderInput}
                />
                <div
                  className={`${styles.genderOption} ${
                    formData.gender === "female" ? styles.selected : ""
                  } ${touched.gender && errors.gender ? styles.error : ""}`}
                >
                  <FaFemale className={styles.genderIcon} />
                  <span>زن</span>
                </div>
              </label>
            </div>
            {touched.gender && errors.gender && (
              <span className={styles.errorMessage}>{errors.gender}</span>
            )}
          </div>

          {/* تاریخ تولد شمسی */}
          <div className={`${styles.inputGroup} ${styles.birthGroup}`}>
            <label>
              تاریخ تولد <span className={styles.required}>*</span>
            </label>
            <div className={styles.dateFields}>
              <select
                name="birthDay"
                value={formData.birthDay}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isBusy}
                aria-label="روز تولد"
                className={`${styles.dateSelect} ${
                  birthDateError ? styles.error : ""
                }`}
              >
                <option value="">روز</option>
                {daysArray.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
              <select
                name="birthMonth"
                value={formData.birthMonth}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isBusy}
                aria-label="ماه تولد"
                className={`${styles.dateSelect} ${
                  birthDateError ? styles.error : ""
                }`}
              >
                <option value="">ماه</option>
                {PERSIAN_MONTHS.map((month, index) => (
                  <option key={month} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
              <select
                name="birthYear"
                value={formData.birthYear}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isBusy}
                aria-label="سال تولد"
                className={`${styles.dateSelect} ${
                  birthDateError ? styles.error : ""
                }`}
              >
                <option value="">سال</option>
                {yearsArray.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            {birthDateError && (
              <span className={styles.errorMessage}>{errors.birthDate}</span>
            )}
          </div>
        </div>

        {!loadingProfile && (
          <p className={styles.orderHint}>
            تکمیل این اطلاعات برای ثبت سفارش الزامی است. آدرس ارسال را در بخش
            «آدرس‌ها» پنل کاربری وارد کنید.
          </p>
        )}

        {/* دکمه ثبت */}
        <div className={styles.buttonContainer}>
          <button
            type="submit"
            className={styles.submitButton}
            disabled={isBusy}
          >
            {saving ? "در حال ذخیره..." : loadingProfile ? "در حال بارگذاری..." : "ثبت اطلاعات"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UserInfoForm;
