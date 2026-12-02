const defaultApiUrl = import.meta.env.DEV
  ? "http://127.0.0.1:8000/"
  : "https://api.rad-gallery-isf.ir/";

const configuredApiUrl = import.meta.env.VITE_API_URL || defaultApiUrl;

export const API_URL = configuredApiUrl.endsWith("/")
  ? configuredApiUrl
  : `${configuredApiUrl}/`;
