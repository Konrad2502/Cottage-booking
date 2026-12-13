import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { DateRange } from "@daypicker/react";

import {
  Users,
  Wifi,
  BedSingle,
  BedDouble,
  Sofa,
  Scaling,
  Flame,
  Plus,
  Minus,
  Trash2,
  CalendarDays,
  Clock3,
  Tag,
} from "lucide-react";

import CottageDetails from "../CottageDetails/CottageDetails";

import type { CottageGuests } from "../GuestSelector/GuestSelector";
import type { CottageExtras, SaunaSession } from "../../types/booking";

import "./CottageCard.scss";

type CottageCardProps = {
  selectedCottages: CottageGuests[];
  selectedDates?: DateRange;
  nights: number;

  // Cena jednego domku za cały pobyt
  price: number;
  basePrice: number;
  discount: number;

  isSelected: boolean;
  extras: Record<number, CottageExtras>;
  saunaSessions: SaunaSession[];

  onSelect: () => void;
  onExtraChange: (
    cottageId: number,
    field: keyof CottageExtras,
    change: number,
  ) => void;
  onAddSaunaSession: (session: SaunaSession) => void;
  onRemoveSaunaSession: (session: SaunaSession) => void;
};

const SAUNA_PRICE = 100;
const SAUNA_HOURS = 4;

// Godziny demonstracyjne — później z backendu
const SAUNA_START_TIMES = ["12:00", "16:00", "20:00"];

// Format lokalnej daty: YYYY-MM-DD
function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Ostatni dzień pobytu, w którym można rozpocząć sesję
function getLastStayDate(checkout: Date): string {
  const date = new Date(checkout);
  date.setDate(date.getDate() - 1);

  return toDateKey(date);
}

// Formatowanie ceny
function formatPrice(price: number, language: string): string {
  return price.toLocaleString(language === "en" ? "en-GB" : "pl-PL", {
    style: "currency",
    currency: "PLN",
  });
}

// Formatowanie daty
function formatDate(dateKey: string, language: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "pl-PL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

// Obliczanie godziny zakończenia sesji sauny
function getEndTime(startTime: string): string {
  const [hours, minutes] = startTime.split(":").map(Number);

  return `${String((hours + SAUNA_HOURS) % 24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

// Obliczanie ceny balii
function getBaliaPrice(days: number): number {
  if (days <= 0) return 0;
  if (days === 1) return 200;

  return 300 + (days - 2) * 150;
}

export default function CottageCard({
  selectedCottages,
  selectedDates,
  nights,
  price,
  basePrice,
  discount,
  isSelected,
  extras,
  saunaSessions,
  onSelect,
  onExtraChange,
  onAddSaunaSession,
  onRemoveSaunaSession,
}: CottageCardProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? "pl";

  // Modal ze szczegółami domku
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Daty pobytu
  const firstStayDate = selectedDates?.from
    ? toDateKey(selectedDates.from)
    : "";

  const lastStayDate = selectedDates?.to
    ? getLastStayDate(selectedDates.to)
    : "";

  // Lokalny wybór daty i godziny sauny.
  // Stan zostanie zainicjalizowany ponownie,
  // gdy MainContent zmieni key komponentu.
  const [saunaDate, setSaunaDate] = useState(firstStayDate);
  const [saunaTime, setSaunaTime] = useState("16:00");
  const [saunaError, setSaunaError] = useState("");

  // Dane testowe — później z backendu
  const availableCount: number = 2;
  const totalCount: number = 3;

  // Czy pobyt obejmuje rzeczywistą promocję?
  const hasPromotion = discount > 0;

  // Dostępne godziny sauny
  const availableTimes = SAUNA_START_TIMES.filter(
    (time) => saunaDate !== firstStayDate || time >= "16:00",
  );

  // Koszt wszystkich sesji sauny
  const saunaTotal = saunaSessions.length * SAUNA_PRICE;

  // Sortowanie sesji chronologicznie
  const sortedSaunaSessions = [...saunaSessions].sort((first, second) =>
    `${first.date}T${first.startTime}`.localeCompare(
      `${second.date}T${second.startTime}`,
    ),
  );

  function handleSaunaDateChange(value: string) {
    setSaunaDate(value);
    setSaunaError("");

    // W dniu przyjazdu sauna najwcześniej od 16:00
    if (value === firstStayDate && saunaTime < "16:00") {
      setSaunaTime("16:00");
    }
  }

  function handleAddSauna() {
    // Sprawdzamy datę i godzinę
    if (
      !saunaDate ||
      saunaDate < firstStayDate ||
      saunaDate > lastStayDate ||
      !availableTimes.includes(saunaTime)
    ) {
      setSaunaError(t("cottageCard.extras.invalidSaunaDate"));

      return;
    }

    // Nie dodajemy dwa razy tego samego terminu
    const alreadySelected = saunaSessions.some(
      (session) =>
        session.date === saunaDate && session.startTime === saunaTime,
    );

    if (alreadySelected) {
      setSaunaError(t("cottageCard.extras.saunaDuplicate"));

      return;
    }

    onAddSaunaSession({
      date: saunaDate,
      startTime: saunaTime,
    });

    setSaunaError("");
  }

  return (
    <>
      <article className="cottage-card">
        {/* ZDJĘCIE */}
        <div className="cottage-card__image-wrapper">
          <img
            src="/images/domki.webp"
            alt={t("cottageCard.imageAlt")}
            className="cottage-card__image"
          />

          <button
            type="button"
            className="cottage-card__details-button"
            onClick={() => setIsDetailsOpen(true)}
          >
            {t("cottageCard.viewDetails")}
          </button>
        </div>

        {/* INFORMACJE O DOMKU */}
        <div className="cottage-card__content">
          <div className="cottage-card__header">
            <h2 className="cottage-card__title">{t("cottageCard.title")}</h2>

            <p className="cottage-card__description">
              {t("cottageCard.description")}
            </p>
          </div>

          {/* WYPOSAŻENIE */}
          <div className="cottage-card__amenities">
            <div className="cottage-card__amenity">
              <Users size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>{t("cottageCard.amenities.guests")}</span>
            </div>

            <div className="cottage-card__amenity">
              <Scaling size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>56 m²</span>
            </div>

            <div className="cottage-card__amenity">
              <Wifi size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>Wi-Fi</span>
            </div>

            <div className="cottage-card__amenity">
              <BedSingle size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>{t("cottageCard.amenities.singleBeds")}</span>
            </div>

            <div className="cottage-card__amenity">
              <BedDouble size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>{t("cottageCard.amenities.doubleBed")}</span>
            </div>

            <div className="cottage-card__amenity">
              <Sofa size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>{t("cottageCard.amenities.sofa")}</span>
            </div>

            <div className="cottage-card__amenity">
              <Flame size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>{t("cottageCard.amenities.fireplace")}</span>
            </div>
          </div>

          {/* DOSTĘPNOŚĆ — DANE TESTOWE */}
          <p className="cottage-card__availability">
            {availableCount === 1
              ? t("cottageCard.lastAvailable", {
                  total: totalCount,
                })
              : t("cottageCard.available", {
                  available: availableCount,
                  total: totalCount,
                })}
          </p>

          {/* CENA POBYTU */}
          <div className="cottage-card__footer">
            <div className="cottage-card__price-wrapper">
              {/* Cena przed promocją */}
              {hasPromotion && (
                <span className="cottage-card__price-before">
                  {formatPrice(basePrice, language)}
                </span>
              )}

              {/* Aktualna cena */}
              <strong
                className={`cottage-card__price ${
                  hasPromotion ? "cottage-card__price--promotion" : ""
                }`}
              >
                {formatPrice(price, language)}
              </strong>

              {/* Oszczędności */}
              {hasPromotion && (
                <span className="cottage-card__savings">
                  <Tag size={14} strokeWidth={1.8} aria-hidden="true" />

                  {t("cottageCard.youSave", {
                    amount: formatPrice(discount, language),
                  })}
                </span>
              )}

              <span className="cottage-card__price-label">
                {t("cottageCard.priceLabel")}
              </span>
            </div>

            <button
              type="button"
              className="cottage-card__button"
              onClick={onSelect}
              disabled={isSelected}
              aria-expanded={isSelected}
              aria-controls={isSelected ? "cottage-extras" : undefined}
            >
              {isSelected ? t("cottageCard.selected") : t("cottageCard.select")}
            </button>
          </div>
        </div>

        {/* DODATKI */}
        {isSelected && (
          <section
            className="cottage-card__extras"
            id="cottage-extras"
            aria-labelledby="cottage-extras-title"
          >
            <h3
              className="cottage-card__extras-title"
              id="cottage-extras-title"
            >
              {t("cottageCard.extras.title")}
            </h3>

            {/* BALIA — OSOBNO DLA KAŻDEJ POZYCJI */}
            {selectedCottages.map((cottage, index) => {
              const cottageExtras = extras[cottage.id] ?? {
                baliaDays: 0,
              };

              const baliaPrice = getBaliaPrice(cottageExtras.baliaDays);

              const cottageNumber = index + 1;

              return (
                <div className="cottage-card__extras-group" key={cottage.id}>
                  {selectedCottages.length > 1 && (
                    <h4 className="cottage-card__extras-group-title">
                      {t("cottageCard.extras.bookingCottage", {
                        number: cottageNumber,
                      })}
                    </h4>
                  )}

                  <div className="cottage-card__extra">
                    <div className="cottage-card__extra-info">
                      <h4 className="cottage-card__extra-name">
                        {t("cottageCard.extras.hotTub")}
                      </h4>

                      <p className="cottage-card__extra-description">
                        {t("cottageCard.extras.hotTubDescription")}
                      </p>
                    </div>

                    <div className="cottage-card__extra-actions">
                      <div className="cottage-card__extra-price">
                        <strong>{formatPrice(baliaPrice, language)}</strong>

                        <span>{t("cottageCard.extras.total")}</span>
                      </div>

                      <div className="cottage-card__counter">
                        {/* MINUS */}
                        <button
                          type="button"
                          className="cottage-card__counter-button"
                          disabled={cottageExtras.baliaDays === 0}
                          onClick={() =>
                            onExtraChange(cottage.id, "baliaDays", -1)
                          }
                          aria-label={t("cottageCard.extras.decreaseHotTub", {
                            number: cottageNumber,
                          })}
                        >
                          <Minus size={16} aria-hidden="true" />
                        </button>

                        <span className="cottage-card__counter-value">
                          {cottageExtras.baliaDays}
                        </span>

                        {/* PLUS */}
                        <button
                          type="button"
                          className="cottage-card__counter-button cottage-card__counter-button--plus"
                          disabled={cottageExtras.baliaDays >= nights}
                          onClick={() =>
                            onExtraChange(cottage.id, "baliaDays", 1)
                          }
                          aria-label={t("cottageCard.extras.increaseHotTub", {
                            number: cottageNumber,
                          })}
                        >
                          <Plus size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* SAUNA — JEDNA DLA CAŁEJ REZERWACJI */}
            <div className="cottage-card__extra cottage-card__extra--sauna">
              <div className="cottage-card__extra-info">
                <h4 className="cottage-card__extra-name">
                  {t("cottageCard.extras.sauna")}
                </h4>

                <p className="cottage-card__extra-description">
                  {t("cottageCard.extras.saunaDescription")}
                </p>
              </div>

              <div className="cottage-card__sauna-price">
                {formatPrice(saunaTotal, language)}

                <span>{t("cottageCard.extras.total")}</span>
              </div>

              {/* WYBÓR DATY I GODZINY SAUNY */}
              <div className="cottage-card__sauna-form">
                <div className="cottage-card__sauna-field">
                  <label htmlFor="sauna-date">
                    <CalendarDays size={16} aria-hidden="true" />
                    {t("cottageCard.extras.saunaDate")}
                  </label>

                  <input
                    id="sauna-date"
                    type="date"
                    value={saunaDate}
                    min={firstStayDate}
                    max={lastStayDate}
                    onChange={(event) =>
                      handleSaunaDateChange(event.target.value)
                    }
                  />
                </div>

                <div className="cottage-card__sauna-field">
                  <label htmlFor="sauna-time">
                    <Clock3 size={16} aria-hidden="true" />
                    {t("cottageCard.extras.saunaTime")}
                  </label>

                  <select
                    id="sauna-time"
                    value={saunaTime}
                    onChange={(event) => {
                      setSaunaTime(event.target.value);
                      setSaunaError("");
                    }}
                  >
                    {availableTimes.map((time) => (
                      <option key={time} value={time}>
                        {time}–{getEndTime(time)}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="cottage-card__sauna-add"
                  onClick={handleAddSauna}
                >
                  <Plus size={18} aria-hidden="true" />

                  {t("cottageCard.extras.addSauna")}
                </button>
              </div>

              {/* BŁĄD WYBORU SAUNY */}
              {saunaError && (
                <p className="cottage-card__sauna-error" role="alert">
                  {saunaError}
                </p>
              )}

              {/* INFORMACJA O MOŻLIWOŚCI ZMIANY TERMINU */}
              <p className="cottage-card__sauna-note">
                {t("cottageCard.extras.saunaChangeInfo")}
              </p>

              {/* ZAREZERWOWANE SESJE SAUNY */}
              {sortedSaunaSessions.length > 0 && (
                <div className="cottage-card__sauna-sessions">
                  <h5>{t("cottageCard.extras.selectedSaunaSessions")}</h5>

                  {sortedSaunaSessions.map((session) => (
                    <div
                      key={`${session.date}-${session.startTime}`}
                      className="cottage-card__sauna-session"
                    >
                      <span>
                        {formatDate(session.date, language)}
                        {" · "}
                        {session.startTime}–{getEndTime(session.startTime)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemoveSaunaSession(session)}
                        aria-label={t("cottageCard.extras.removeSauna", {
                          date: formatDate(session.date, language),
                          time: session.startTime,
                        })}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </article>

      {/* MODAL ZE SZCZEGÓŁAMI */}
      {isDetailsOpen &&
        createPortal(
          <CottageDetails onClose={() => setIsDetailsOpen(false)} />,
          document.body,
        )}
    </>
  );
}
