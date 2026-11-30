import { useTranslation } from "react-i18next";
import { CalendarDays, House, Trees } from "lucide-react";

import "./WelcomeSection.scss";

export default function WelcomeSection() {
  const { t } = useTranslation();

  return (
    <section className="welcome-section">
      <div className="welcome-section__header">
        <h1 className="welcome-section__title">{t("welcomeSection.title")}</h1>

        <p className="welcome-section__description">
          {t("welcomeSection.description")}
        </p>
      </div>

      <div className="welcome-section__gallery">
        <img
          src="/images/photo-1.jpg"
          alt={t("welcomeSection.imageAlt")}
          className="welcome-section__image"
        />
      </div>

      <div className="welcome-section__features">
        <div className="welcome-section__feature">
          <House size={24} strokeWidth={1.8} aria-hidden="true" />
          <span>{t("welcomeSection.cottages")}</span>
        </div>

        <div className="welcome-section__feature">
          <CalendarDays size={24} strokeWidth={1.8} aria-hidden="true" />
          <span>{t("welcomeSection.allYear")}</span>
        </div>

        <div className="welcome-section__feature">
          <Trees size={24} strokeWidth={1.8} aria-hidden="true" />
          <span>{t("welcomeSection.nature")}</span>
        </div>
      </div>
    </section>
  );
}
