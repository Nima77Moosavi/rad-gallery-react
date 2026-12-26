import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // اضافه شده
import styles from "./Login.module.css";
import logo from "../../assets/logo-rad-gallery.svg";
import { API_URL } from "../../config";
import axios from "axios";
import FooterMenu from "../../components/FooterMenu/FooterMenu";
import {
  isValidIranianMobile,
  normalizeDigits,
  normalizePhoneInput,
} from "../../utils/phone";
import { notifyAuthChange } from "../../utils/auth";

const toPersianDigits = (value) =>
  String(value ?? "").replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[digit]);

const Login = () => {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [timer, setTimer] = useState(90);

  const navigate = useNavigate(); // استفاده از useNavigate

  useEffect(() => {
    let interval = null;
    if (isCodeSent && timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => prevTimer - 1);
      }, 1000);
    } else if (timer === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isCodeSent, timer]);

  const handlePhoneChange = (e) => {
    setPhoneNumber(normalizePhoneInput(e.target.value));
    setError("");
  };

  const handleCodeChange = (e) => {
    setVerificationCode(
      normalizeDigits(e.target.value).replace(/\D/g, "").slice(0, 6)
    );
    setError("");
  };

  const handleLoginClick = async () => {
    const normalizedPhone = normalizePhoneInput(phoneNumber);
    if (!normalizedPhone) {
      setError("لطفا شماره موبایل را وارد کنید");
      return;
    }
    if (!isValidIranianMobile(normalizedPhone)) {
      setError("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود");
      return;
    }
    setPhoneNumber(normalizedPhone);
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}api/users/send-otp/`, {
        phone_number: normalizedPhone,
      });
      console.log(response);

      await new Promise((resolve) => setTimeout(resolve, 1500));
      setIsCodeSent(true);
      setTimer(90);
      setError("");
    } catch {
      setError("خطا در ارسال کد تأیید");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!verificationCode) {
      setError("لطفا کد تأیید را وارد کنید");
      return;
    }
    if (verificationCode.length !== 6) {
      setError("کد تأیید باید ۶ رقمی باشد");
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}api/users/verify-otp/`, {
        phone_number: normalizePhoneInput(phoneNumber),
        code: normalizeDigits(verificationCode),
      });
      console.log(response.data);
      localStorage.setItem("accessToken", response.data.access);
      localStorage.setItem("refreshToken", response.data.refresh);
      notifyAuthChange();

      await new Promise((resolve) => setTimeout(resolve, 1500));
      setIsVerified(true);
      setError("");
    } catch {
      setError("کد تأیید نادرست است");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditPhone = () => {
    setIsCodeSent(false);
    setVerificationCode("");
    setError("");
    setTimer(90);
  };

  const handlePhoneSubmit = (event) => {
    event.preventDefault();
    if (!isLoading) handleLoginClick();
  };

  const handleCodeSubmit = (event) => {
    event.preventDefault();
    if (!isLoading) handleVerifyCode();
  };

  return (
    <div className={styles.container}>
      <div className={styles.box}>
        <div className={styles.logo} onClick={() => navigate("/")}>
          <img
            src={logo}
            alt="راد گالری"
            className={styles.logoImage}
            width="240"
            height="94"
            decoding="async"
          />
        </div>

        <p className={styles.welcome}>
          سلام به{" "}
          <span className={styles.brand} onClick={() => navigate("/")}>
            راد گالری
          </span>{" "}
          خوش آمدید
        </p>

        {isVerified ? (
          <>
            <p className={styles.instruction}>ورود شما موفقیت‌آمیز بود</p>
            <button className={styles.button} onClick={() => navigate("/")}>
              ادامه خرید
            </button>
            <button
              className={styles.buttonSecondary}
              onClick={() => navigate("/user-panel/account-info")}
            >
              نمایش پنل کاربری
            </button>
          </>
        ) : (
          <>
            <p className={styles.instruction}>
              {!isCodeSent ? (
                "لطفا شماره موبایل خود را وارد کنید"
              ) : (
                <>
                  کد تأیید به شماره{" "}
                  <span className={styles.sentPhone} dir="ltr">
                    {toPersianDigits(phoneNumber)}
                  </span>{" "}
                  ارسال شد
                </>
              )}
            </p>

            {error && <div className={styles.error}>{error}</div>}

            {!isCodeSent ? (
              <form
                className={styles.form}
                onSubmit={handlePhoneSubmit}
                noValidate
              >
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="مثال: ۰۹۱۲۳۴۵۶۷۸۹"
                  value={toPersianDigits(phoneNumber)}
                  onChange={handlePhoneChange}
                  className={styles.input}
                  maxLength="11"
                  autoFocus
                />
                <button
                  type="submit"
                  className={styles.button}
                  disabled={isLoading}
                >
                  {isLoading ? "در حال ارسال..." : "دریافت کد تأیید"}
                </button>
              </form>
            ) : (
              <form
                className={styles.form}
                onSubmit={handleCodeSubmit}
                noValidate
              >
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="کد ۶ رقمی"
                  value={toPersianDigits(verificationCode)}
                  onChange={handleCodeChange}
                  className={styles.input}
                  maxLength="6"
                  autoFocus
                />
                <button
                  type="submit"
                  className={styles.button}
                  disabled={isLoading}
                >
                  {isLoading ? "در حال بررسی..." : "تایید و ورود"}
                </button>
                {timer > 0 ? (
                  <p className={styles.timer}>
                    ارسال مجدد کد: {toPersianDigits(timer)} ثانیه
                  </p>
                ) : (
                  <button
                    type="button"
                    className={styles.button}
                    onClick={handleLoginClick}
                    disabled={isLoading}
                  >
                    ارسال مجدد کد
                  </button>
                )}
                <button
                  type="button"
                  className={styles.editPhone}
                  onClick={handleEditPhone}
                >
                  ویرایش شماره موبایل
                </button>
              </form>
            )}
          </>
        )}

        <p className={styles.terms}>
          ورود شما به معنای پذیرش{" "}
          <a href="/terms" className={styles.link}>
            شرایط و قوانین
          </a>{" "}
          راد گالری  است
        </p>
      </div>
      <FooterMenu />
    </div>
  );
};

export default Login;
