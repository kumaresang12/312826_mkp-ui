import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import ar from "./locales/ar/translation.json";
import de from "./locales/de/translation.json";
import en from "./locales/en/translation.json";
import es from "./locales/es/translation.json";
import fr from "./locales/fr/translation.json";
import it from "./locales/it/translation.json";
import ja from "./locales/ja/translation.json";
import ko from "./locales/ko/translation.json";
import pt from "./locales/pt/translation.json";

export const SUPPORTED_LANGS = /** @type {const} */ (["en", "es", "fr", "de", "pt", "it", "ar", "ja", "ko"]);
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

  try {
    const candidates = window.navigator?.languages?.length
      ? window.navigator.languages
      : [window.navigator?.language].filter(Boolean);

    for (const cand of candidates) {
      const normalized = normalizeLanguage(cand);
      if (normalized && SUPPORTED_LANGS.includes(normalized)) return normalized;
    }
  } catch {
    // ignore navigator failures
  }

  return FALLBACK_LANG;
}

export const INITIAL_LANGUAGE = getBestInitialLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
    fr: { translation: fr },
    de: { translation: de },
    pt: { translation: pt },
    it: { translation: it },
    ar: { translation: ar },
    ja: { translation: ja },
    ko: { translation: ko },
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

/**
 * Apply lang/dir for marketplace UI.
 * When embedded in Canvas, NEVER flip documentElement.dir — that mirrors the whole
 * Canvas shell (topbar/sidebar). Scope RTL to `.neump-root` only.
 */
export function applyMarketplaceLanguageDirection(lng) {
  if (typeof document === "undefined") return;

  const normalized = normalizeLanguage(lng) || FALLBACK_LANG;
  const isRtl = normalized === "ar";
  const embedded =
    typeof window !== "undefined" && window.__NEUMP_EMBEDDED__ === true;
  const remoteRoot = document.querySelector(
    '[data-canvas-remote="neump"], .neump-root',
  );

  if (embedded) {
    // Embedded in Canvas: keep BOTH the host document and marketplace shell LTR.
    // Setting dir=rtl here used to mirror Canvas chrome + flip the marketplace
    // sidebar/toolbar. Arabic strings still translate via i18n; text direction for
    // copy can be handled in content blocks without remirroring the whole layout.
    document.documentElement.dir = "ltr";
    if (remoteRoot) {
      remoteRoot.setAttribute("lang", normalized);
      remoteRoot.setAttribute("dir", "ltr");
      remoteRoot.setAttribute("data-lang", normalized);
      remoteRoot.setAttribute("data-rtl", isRtl ? "true" : "false");
    }
    return;
  }

  document.documentElement.lang = normalized;
  document.documentElement.dir = isRtl ? "rtl" : "ltr";
  if (remoteRoot) {
    remoteRoot.setAttribute("lang", normalized);
    remoteRoot.setAttribute("dir", isRtl ? "rtl" : "ltr");
  }
}

if (typeof window !== "undefined") {
  i18n.on("languageChanged", (lng) => {
    const normalized = normalizeLanguage(lng) || FALLBACK_LANG;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
      // ignore storage failures
    }
    applyMarketplaceLanguageDirection(normalized);
  });

  // Apply for the initial language as well (languageChanged may not re-fire).
  applyMarketplaceLanguageDirection(i18n.resolvedLanguage || i18n.language || INITIAL_LANGUAGE);
}

export default i18n;

