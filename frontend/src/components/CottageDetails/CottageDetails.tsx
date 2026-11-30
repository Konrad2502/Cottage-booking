import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  TbWifi,
  TbFence,
  TbTemperature,
  TbBeach,
  TbArmchair,
  TbGrill,
  TbTeapot,
  TbCooker,
  TbToolsKitchen2,
  TbDeviceTv,
  TbFlame,
  TbParking,
  TbPaw,
  TbBath,
  TbFlower,
  TbTrees,
  TbUsers,
  TbDimensions,
  TbBed,
  TbSofa,
  TbX,
} from "react-icons/tb";

import { FaShower } from "react-icons/fa";
import { PiHairDryer, PiTowel } from "react-icons/pi";
import { MdOutlinePool, MdHotTub } from "react-icons/md";

import type { IconType } from "react-icons";
import "./CottageDetails.scss";

type CottageDetailsProps = {
  onClose: () => void;
};

type Amenity = {
  labelKey: string;
  icon: IconType;
  extraPaid?: boolean;
};

// Zdjęcia domków
const cottageImages = [
  "/images/photo-1.jpg",
  "/images/photo-2.webp",
  "/images/photo-3.webp",
  "/images/photo-4.webp",
  "/images/photo-5.webp",
  "/images/photo-6.webp",
  "/images/photo-7.jpg",
  "/images/photo-8.webp",
  "/images/photo-9.webp",
  "/images/photo-10.webp",
];

// Podstawowe informacje o domku
const cottageInfo: Amenity[] = [
  { labelKey: "guests", icon: TbUsers },
  { labelKey: "area", icon: TbDimensions },
  { labelKey: "singleBeds", icon: TbBed },
  { labelKey: "doubleBed", icon: TbBed },
  { labelKey: "sofa", icon: TbSofa },
  { labelKey: "fireplace", icon: TbFlame },
];

// Wyposażenie i udogodnienia
const amenities: Amenity[] = [
  { labelKey: "wifi", icon: TbWifi },
  { labelKey: "terrace", icon: TbFence },
  { labelKey: "heating", icon: TbTemperature },
  { labelKey: "sunLounger", icon: TbBeach },
  { labelKey: "gardenFurniture", icon: TbArmchair },
  { labelKey: "grill", icon: TbGrill },
  { labelKey: "kettle", icon: TbTeapot },
  { labelKey: "kitchenette", icon: TbCooker },
  { labelKey: "kitchenware", icon: TbToolsKitchen2 },
  { labelKey: "tv", icon: TbDeviceTv },
  { labelKey: "fireplace", icon: TbFlame },
  { labelKey: "shower", icon: FaShower },
  { labelKey: "towels", icon: PiTowel },
  { labelKey: "hairDryer", icon: PiHairDryer },
  { labelKey: "parking", icon: TbParking },
  { labelKey: "pets", icon: TbPaw },
  { labelKey: "gardenView", icon: TbFlower },
  { labelKey: "forestView", icon: TbTrees },
  { labelKey: "pool", icon: MdOutlinePool },
  { labelKey: "sauna", icon: MdHotTub, extraPaid: true },
  { labelKey: "hotTub", icon: TbBath, extraPaid: true },
];

export default function CottageDetails({ onClose }: CottageDetailsProps) {
  const { t } = useTranslation();

  // Aktualne zdjęcie w galerii
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Referencja do okna modala
  const dialogRef = useRef<HTMLElement | null>(null);

  // Referencja do przycisku zamykania
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Najnowsza funkcja onClose
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Obsługa modala
  useEffect(() => {
    const previouslyFocusedElement = document.activeElement;

    const previousOverflow = document.body.style.overflow;

    // Blokujemy przewijanie strony
    document.body.style.overflow = "hidden";

    // Fokus na przycisku zamykania
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      // Zatrzymanie fokusu wewnątrz modala
      if (event.key === "Tab" && dialogRef.current) {
        const focusableElements =
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          );

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (!firstElement || !lastElement) {
          event.preventDefault();
          return;
        }

        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        } else if (!dialogRef.current.contains(document.activeElement)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      // Przywracamy przewijanie strony
      document.body.style.overflow = previousOverflow;

      // Przywracamy poprzedni fokus
      if (previouslyFocusedElement instanceof HTMLElement) {
        previouslyFocusedElement.focus();
      }
    };
  }, []);

  function handlePreviousImage() {
    setCurrentImageIndex((previousIndex) =>
      previousIndex === 0 ? cottageImages.length - 1 : previousIndex - 1,
    );
  }

  function handleNextImage() {
    setCurrentImageIndex((previousIndex) =>
      previousIndex === cottageImages.length - 1 ? 0 : previousIndex + 1,
    );
  }

  return (
    <>
      {/* Przyciemnione tło */}
      <div
        className="cottage-details__overlay"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <section
        ref={dialogRef}
        className="cottage-details"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cottage-details-title"
      >
        {/* Zamykanie */}
        <button
          ref={closeButtonRef}
          type="button"
          className="cottage-details__close"
          onClick={onClose}
          aria-label={t("cottageDetails.close")}
        >
          <TbX size={24} aria-hidden="true" />
        </button>

        <div className="cottage-details__content">
          {/* Nagłówek */}
          <div className="cottage-details__header">
            <h2 className="cottage-details__title" id="cottage-details-title">
              {t("cottageDetails.title")}
            </h2>

            <p className="cottage-details__subtitle">
              {t("cottageDetails.subtitle")}
            </p>
          </div>

          {/* Galeria zdjęć */}
          <div
            className="cottage-details__gallery"
            role="group"
            aria-label={t("cottageDetails.galleryLabel")}
          >
            {cottageImages.map((image, index) => (
              <img
                key={image}
                src={image}
                alt={t("cottageDetails.imageAlt", {
                  number: index + 1,
                })}
                className={`cottage-details__image ${
                  index === currentImageIndex
                    ? "cottage-details__image--active"
                    : ""
                }`}
                aria-hidden={index !== currentImageIndex}
              />
            ))}

            {cottageImages.length > 1 && (
              <div className="cottage-details__gallery-controls">
                <button
                  type="button"
                  className="cottage-details__gallery-button"
                  onClick={handlePreviousImage}
                  aria-label={t("cottageDetails.previousImage")}
                >
                  <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="cottage-details__gallery-button"
                  onClick={handleNextImage}
                  aria-label={t("cottageDetails.nextImage")}
                >
                  <ChevronRight
                    size={22}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}

            <span
              className="cottage-details__gallery-counter"
              aria-live="polite"
              aria-atomic="true"
            >
              {currentImageIndex + 1} / {cottageImages.length}
            </span>
          </div>

          {/* Podstawowe informacje */}
          <section className="cottage-details__section">
            <h3 className="cottage-details__section-title">
              {t("cottageDetails.infoTitle")}
            </h3>

            <div className="cottage-details__info">
              {cottageInfo.map(({ labelKey, icon: Icon }) => (
                <div className="cottage-details__info-item" key={labelKey}>
                  <Icon size={30} aria-hidden="true" />
                  <span>{t(`cottageDetails.info.${labelKey}`)}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Wyposażenie */}
          <section className="cottage-details__section">
            <h3 className="cottage-details__section-title">
              {t("cottageDetails.amenitiesTitle")}
            </h3>

            <div className="cottage-details__amenities">
              {amenities.map(({ labelKey, icon: Icon, extraPaid }) => (
                <div className="cottage-details__amenity" key={labelKey}>
                  <Icon
                    size={30}
                    className="cottage-details__amenity-icon"
                    aria-hidden="true"
                  />

                  <span className="cottage-details__amenity-label">
                    {t(`cottageDetails.amenities.${labelKey}`)}
                  </span>

                  {extraPaid && (
                    <span className="cottage-details__amenity-extra">
                      {t("cottageDetails.extraPaid")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Opis domku */}
          <section className="cottage-details__section">
            <h3 className="cottage-details__section-title">
              {t("cottageDetails.descriptionTitle")}
            </h3>

            <div className="cottage-details__description">
              <p>{t("cottageDetails.description.intro")}</p>

              <p>{t("cottageDetails.description.interior")}</p>

              <h4>{t("cottageDetails.description.relaxTitle")}</h4>

              <p>
                {t("cottageDetails.description.hotTubText")}{" "}
                <strong>{t("cottageDetails.description.hotTubPrice")}</strong>
              </p>

              <p>
                {t("cottageDetails.description.saunaText")}{" "}
                <strong>{t("cottageDetails.description.saunaPrice")}</strong>{" "}
                {t("cottageDetails.description.saunaBooking")}
              </p>

              <p>{t("cottageDetails.description.pool")}</p>

              <h4>{t("cottageDetails.description.activitiesTitle")}</h4>

              <p>{t("cottageDetails.description.activities")}</p>

              <p>{t("cottageDetails.description.outdoors")}</p>

              <p>
                <strong>{t("cottageDetails.description.conclusion")}</strong>
              </p>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}
