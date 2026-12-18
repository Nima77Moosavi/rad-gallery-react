const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const normalizeDigits = (value) =>
  String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));

export const normalizePhoneInput = (value) =>
  normalizeDigits(value).replace(/\D/g, "").slice(0, 11);

export const isValidIranianMobile = (value) =>
  /^09\d{9}$/.test(normalizePhoneInput(value));
