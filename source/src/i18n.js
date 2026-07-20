import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en/translation.json";

export const SUPPORTED_LANGS = /** @type {const} */ (["en"]);
export const FALLBACK_LANG = "en";
export const LANGUAGE_STORAGE_KEY = "mp-lang";

/**
 * @param {unknown} lng
 * @returns {string | null}
 */
export function normalizeLanguage(lng) {
  if (typeof lng !== "string") return null;
  const cleaned = lng.trim().replace("_", "-").toLowerCase();
  if (!cleaned) return null;
  const base = cleaned.split("-")[0];
  return base || null;
}

/**
 * @param {unknown} lng
 * @returns {lng is (typeof SUPPORTED_LANGS)[number]}
 */
export function isSupportedLanguage(lng) {
  const normalized = normalizeLanguage(lng);
  return normalized ? SUPPORTED_LANGS.includes(normalized) : false;
}

export function getBestInitialLanguage() {
  if (typeof window === "undefined") return FALLBACK_LANG;

  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    const fromStorage = normalizeLanguage(stored);
    if (fromStorage && SUPPORTED_LANGS.includes(fromStorage)) return fromStorage;
  } catch {
    // ignore storage failures
  }

  return FALLBACK_LANG;
}

export const INITIAL_LANGUAGE = getBestInitialLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
  },
  lng: INITIAL_LANGUAGE,
  fallbackLng: FALLBACK_LANG,
  supportedLngs: SUPPORTED_LANGS,
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
  returnNull: false,
});

if (typeof window !== "undefined") {
  i18n.on("languageChanged", (lng) => {
    const normalized = normalizeLanguage(lng) || FALLBACK_LANG;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
      // ignore storage failures
    }
  });
}

export default i18n;
