import { useTranslation } from "react-i18next";
import { CalendarDays, Users, ArrowRight } from "lucide-react";
import type { DateRange } from "@daypicker/react";

import type { CottageGuests } from "../GuestSelector/GuestSelector";
import type { BookingLine, SaunaSession } from "../../types/booking";

import "./BookingSummary.scss";

type BookingSummaryProps = {
  isSearchComplete: boolean;
  hasSelectedDates: boolean;
  hasConfirmedGuests: boolean;
  selectedCottages: CottageGuests[];
  selectedDates?: DateRange;
  nights: number;
  isCottageSelected: boolean;
  bookingLines: BookingLine[];
  bookingTotal: number;

  saunaSessions: SaunaSession[];
  saunaTotal: number;

  isCheckoutStep: boolean;
  hasAcceptedTerms: boolean;
  onNextStep: () => void;
  onBackFromCheckout: () => void;
  onBackToOffer: () => void;
};

const DEPOSIT_RATE = 0.3;
const SAUNA_HOURS = 4;

// Formatowanie ceny zgodnie z językiem
function formatPrice(price: number, language: string): string {
  return price.toLocaleString(language === "en" ? "en-GB" : "pl-PL", {
    style: "currency",
    currency: "PLN",
  });
}

// Formatowanie miesiąca i roku
function formatMonth(date: Date, language: string): string {
  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "pl-PL", {
    month: "short",
    year: "numeric",
  }).format(date);
}

// Formatowanie daty sesji sauny
function formatSaunaDate(dateKey: string, language: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "pl-PL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

// Obliczanie godziny zakończenia sesji sauny
function getEndTime(startTime: string): string {
  const [hours, minutes] = startTime.split(":").map(Number);

  return `${String((hours + SAUNA_HOURS) % 24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export default function BookingSummary({
  isSearchComplete,
  hasSelectedDates,
  hasConfirmedGuests,
  selectedCottages,
  selectedDates,
  nights,
  isCottageSelected,
  bookingLines,
  bookingTotal,
  saunaSessions,
  saunaTotal,
  isCheckoutStep,
  hasAcceptedTerms,
  onNextStep,
  onBackFromCheckout,
  onBackToOffer,
}: BookingSummaryProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? "pl";

  const from = selectedDates?.from;
  const to = selectedDates?.to;

  // Przedpłata 30%
  const depositAmount = Math.round(bookingTotal * DEPOSIT_RATE * 100) / 100;

  // Sesje sauny posortowane chronologicznie
  const sortedSaunaSessions = [...saunaSessions].sort((first, second) =>
    `${first.date}T${first.startTime}`.localeCompare(
      `${second.date}T${second.startTime}`,
    ),
  );

  return (
    <section
      className="booking-summary"
      aria-labelledby="booking-summary-title"
    >
      <h2 className="booking-summary__title" id="booking-summary-title">
        {t("bookingSummary.title")}
      </h2>

      {/* BRAK WYBRANYCH DAT LUB GOŚCI */}
      {!isSearchComplete && (
        <div className="booking-summary__empty">
          {!hasSelectedDates ? (
            <>
              <CalendarDays size={28} strokeWidth={1.5} aria-hidden="true" />

              <p className="booking-summary__message">
                {t("bookingSummary.noDates")}
              </p>

              <p className="booking-summary__description">
                {t("bookingSummary.noDatesDescription")}
              </p>
            </>
          ) : !hasConfirmedGuests ? (
            <>
              <Users size={28} strokeWidth={1.5} aria-hidden="true" />

              <p className="booking-summary__message">
                {t("bookingSummary.noGuests")}
              </p>

              <p className="booking-summary__description">
                {t("bookingSummary.noGuestsDescription")}
              </p>
            </>
          ) : null}
        </div>
      )}

      {/* WYBRANE POZYCJE DOMKÓW — PRZED WYBOREM OFERTY */}
      {isSearchComplete && !isCottageSelected && (
        <div className="booking-summary__cottages">
          {selectedCottages.map((cottage, index) => (
            <div className="booking-summary__cottage" key={cottage.id}>
              <h3 className="booking-summary__cottage-title">
                {t("bookingSummary.bookingCottage", {
                  number: index + 1,
                })}
              </h3>

              <p className="booking-summary__guests">
                {cottage.adults} ×{" "}
                {t("bookingSummary.adults", {
                  count: cottage.adults,
                })}
              </p>

              {cottage.children > 0 && (
                <p className="booking-summary__guests">
                  {cottage.children} ×{" "}
                  {t("bookingSummary.children", {
                    count: cottage.children,
                  })}{" "}
                  {t("bookingSummary.childrenAge")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* PODSUMOWANIE WYBRANEJ OFERTY */}
      {isSearchComplete && isCottageSelected && from && to && (
        <div className="booking-summary__details">
          {/* DATY POBYTU */}
          <div className="booking-summary__dates">
            <div className="booking-summary__date">
              <strong>{from.getDate()}</strong>

              <span>{formatMonth(from, language)}</span>

              <small>{t("bookingSummary.checkIn")}</small>
            </div>

            <div className="booking-summary__date">
              <strong>{to.getDate()}</strong>

              <span>{formatMonth(to, language)}</span>

              <small>{t("bookingSummary.checkOut")}</small>
            </div>

            <div className="booking-summary__date">
              <strong>{nights}</strong>

              <span>
                {t("bookingSummary.nights", {
                  count: nights,
                })}
              </span>

              <small>{t("bookingSummary.stay")}</small>
            </div>
          </div>

          {/* ZDJĘCIE OFERTY */}
          <div className="booking-summary__image-wrapper">
            <img
              src="/images/domki.webp"
              alt={t("bookingSummary.imageAlt")}
              className="booking-summary__image"
            />

            <div className="booking-summary__image-label">
              <span>{t("bookingSummary.selectedOffer")}</span>

              <strong>{t("bookingSummary.cottageTitle")}</strong>
            </div>
          </div>

          {/* DOMKI I BALIE */}
          <div className="booking-summary__selected-cottages">
            {bookingLines.map((line, index) => (
              <div className="booking-summary__selected-cottage" key={line.id}>
                <div className="booking-summary__selected-header">
                  <h3>
                    {bookingLines.length > 1
                      ? t("bookingSummary.bookingCottage", {
                          number: index + 1,
                        })
                      : t("bookingSummary.cottageTitle")}
                  </h3>

                  <strong>{formatPrice(line.total, language)}</strong>
                </div>

                {/* LICZBA GOŚCI */}
                <p className="booking-summary__guests">
                  {line.adults} ×{" "}
                  {t("bookingSummary.adults", {
                    count: line.adults,
                  })}
                  {line.children > 0 && (
                    <>
                      {", "}
                      {line.children} ×{" "}
                      {t("bookingSummary.children", {
                        count: line.children,
                      })}
                    </>
                  )}
                </p>

                {/* CENA POBYTU */}
                <p className="booking-summary__item-detail">
                  {t("bookingSummary.accommodation")}:{" "}
                  {formatPrice(line.cottagePrice, language)}
                </p>

                {/* BALIA */}
                {line.baliaDays > 0 && (
                  <p className="booking-summary__item-detail">
                    {t("bookingSummary.hotTub")} ({line.baliaDays}{" "}
                    {t("bookingSummary.days", {
                      count: line.baliaDays,
                    })}
                    ): {formatPrice(line.baliaPrice, language)}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* SAUNA — JEDNA DLA CAŁEJ REZERWACJI */}
          {sortedSaunaSessions.length > 0 && (
            <div className="booking-summary__selected-cottage">
              <div className="booking-summary__selected-header">
                <h3>{t("bookingSummary.saunaTitle")}</h3>

                <strong>{formatPrice(saunaTotal, language)}</strong>
              </div>

              {sortedSaunaSessions.map((session) => (
                <p
                  className="booking-summary__item-detail"
                  key={`${session.date}-${session.startTime}`}
                >
                  {formatSaunaDate(session.date, language)}
                  {" · "}
                  {session.startTime}–{getEndTime(session.startTime)}
                </p>
              ))}
            </div>
          )}

          {/* CENA CAŁKOWITA I PRZEDPŁATA */}
          <div className="booking-summary__payment">
            <div className="booking-summary__total">
              <span>{t("bookingSummary.total")}</span>

              <strong>{formatPrice(bookingTotal, language)}</strong>
            </div>

            <div className="booking-summary__deposit">
              <span>
                {t("bookingSummary.deposit", {
                  percent: DEPOSIT_RATE * 100,
                })}
              </span>

              <strong>{formatPrice(depositAmount, language)}</strong>
            </div>
          </div>

          {/* PRZYCISK REZERWACJI */}
          {isCheckoutStep ? (
            <>
              <button
                type="submit"
                form="booking-checkout-form"
                className="booking-summary__next booking-summary__next--reserve"
                disabled={!hasAcceptedTerms}
              >
                <span>
                  <strong>{t("bookingSummary.reserve")}</strong>

                  <small>{t("bookingSummary.paymentObligation")}</small>
                </span>
              </button>

              {!hasAcceptedTerms && (
                <p className="booking-summary__terms-warning" role="status">
                  {t("bookingSummary.termsWarning")}
                </p>
              )}
            </>
          ) : (
            <button
              type="button"
              className="booking-summary__next"
              onClick={onNextStep}
            >
              {t("bookingSummary.next")}

              <ArrowRight size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          )}

          {/* PRZYCISK POWROTU */}
          <button
            type="button"
            className="booking-summary__back"
            onClick={isCheckoutStep ? onBackFromCheckout : onBackToOffer}
          >
            {t("bookingSummary.back")}
          </button>
        </div>
      )}
    </section>
  );
}
