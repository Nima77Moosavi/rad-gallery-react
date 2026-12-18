export const AUTH_CHANGE_EVENT = "rad-auth-change";

export const isLoggedIn = () => Boolean(localStorage.getItem("accessToken"));

export const notifyAuthChange = () => {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};

export const logoutUser = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  notifyAuthChange();
};
