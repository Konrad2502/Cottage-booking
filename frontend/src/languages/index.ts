
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import pl from "./locales/pl.json";
import en from "./locales/en.json";

export const LANGUAGE_STORAGE_KEY = "dlugoszowka-language";

// Obsługiwane języki
export type Language = "pl" | "en";

// Pobieramy język zapisany przez użytkownika
function getSavedLanguage(): Language {
  const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);

  return savedLanguage === "en" ? "en" : "pl";
}

void i18n.use(initReactI18next).init({
  resources: {
    pl: {
      translation: pl,
    },
    en: {
      translation: en,
    },
  },

  // Język początkowy
  lng: getSavedLanguage(),

  // Język zapasowy
  fallbackLng: "pl",

  // Domyślna przestrzeń tłumaczeń
  defaultNS: "translation",

  interpolation: {
    escapeValue: false,
  },
});

// Zapamiętujemy język po każdej zmianie
i18n.on("languageChanged", (language) => {
  if (language === "pl" || language === "en") {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language;
  }
});

document.documentElement.lang = i18n.language;

export default i18n;
