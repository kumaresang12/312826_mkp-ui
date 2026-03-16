import Cookies from 'universal-cookie';
import { cookiesSection } from './dynamicValues.config';

export const cookies = new Cookies();

export const getCookie = (name) => cookies.get(name);

export const setCookie = (name, val, options) =>
  cookies.set(name, val, { secure: true, sameSite: "strict", ...options });

export const clearCookie = (name, options) => cookies.remove(name, options);

export const deleteCookies = () => {
  const { cookiesAndSessionCommonKey = "" } = cookiesSection || {};
  const allCookies = document.cookie.split(';');
  const matchVal = cookiesAndSessionCommonKey;
  const pattern = `^${matchVal}`;
  const re = new RegExp(pattern, 'i');

  if (allCookies.length > 0) {
    for (let i = 0; i < allCookies.length; i += 1) {
      const cookiePair = allCookies[i]?.trim();
      if (!cookiePair) continue;
      const [rawName] = cookiePair.split("=");
      const cookieName = rawName?.trim();
      if (!cookieName) continue;
      if (re.test(cookieName)) {
        clearCookie(cookieName, { path: "/" });
      }
    }
  }
};

export const deleteSessionStorageValue = () => {
  const { cookiesAndSessionCommonKey = "" } = cookiesSection || {};
  const matchVal = cookiesAndSessionCommonKey;
  const pattern = `^${matchVal}`;
  const re = new RegExp(pattern, 'i');
  const keys = Object.keys(sessionStorage);

  for (const key of keys) {
    if (re.test(key)) {
      sessionStorage.removeItem(key);
    }
  }
};
