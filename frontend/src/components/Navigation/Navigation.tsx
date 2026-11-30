import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import type { Language } from "../../languages";

import "./Navigation.scss";

export default function Navigation() {
  const { t, i18n } = useTranslation();

  // Aktualny język z konfiguracji i18next
  const language = i18n.resolvedLanguage;

  // Zmiana języka całej aplikacji
  function handleChangeLanguage(newLanguage: Language) {
    void i18n.changeLanguage(newLanguage);
  }

  return (
    <header className="navigation">
      <Link to="/" className="navigation__logo">
        DOMKI DŁUGOSZÓWKA
      </Link>

      <nav
        className="navigation__actions"
        aria-label={t("navigation.mainNavigation")}
      >
        <Link to="/my-booking" className="navigation__booking">
          {t("navigation.myBooking")}
        </Link>

        <div
          className="navigation__languages"
          role="group"
          aria-label={t("navigation.chooseLanguage")}
        >
          <button
            type="button"
            className={`navigation__language ${
              language === "pl" ? "navigation__language--active" : ""
            }`}
            onClick={() => handleChangeLanguage("pl")}
            aria-pressed={language === "pl"}
            lang="pl"
          >
            PL
          </button>

          <button
            type="button"
            className={`navigation__language ${
              language === "en" ? "navigation__language--active" : ""
            }`}
            onClick={() => handleChangeLanguage("en")}
            aria-pressed={language === "en"}
            lang="en"
          >
            EN
          </button>
        </div>
      </nav>
    </header>
  );
}
