import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  DayPicker,
  DayButton,
  type DateRange,
  type DayButtonProps,
} from "@daypicker/react";

import { pl, enGB } from "@daypicker/react/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { getDailyPrice, getStayPrice } from "../../data/mockPricing";

import "@daypicker/react/style.css";
import "./BookingCalendar.scss";

type BookingCalendarProps = {
  initialRange?: DateRange;
  onConfirm: (range: DateRange) => void;
};

const MIN_NIGHTS = 2;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// Liczba noclegów
function getNights(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());

  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());

  return (end - start) / MILLISECONDS_PER_DAY;
}

// Porównywanie dni
function isSameDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

// Kompaktowa cena w kalendarzu
function formatDailyPrice(price: number, language: string): string {
  return language === "en" ? `${price} PLN` : `${price} zł`;
}

// Pełna cena w podsumowaniu
function formatPrice(price: number, language: string): string {
  return price.toLocaleString(language === "en" ? "en-GB" : "pl-PL", {
    style: "currency",
    currency: "PLN",
    maximumFractionDigits: 0,
  });
}

// Przycisk z numerem dnia i ceną
function CalendarDayButton(props: DayButtonProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? "pl";
  const price = getDailyPrice(props.day.date);

  const isDisabled = Boolean(
    props.modifiers.disabled || props.modifiers.hidden,
  );

  const hasPromotion = price.discountPercent > 0;

  const priceDescription = hasPromotion
    ? t("bookingCalendar.discountedDayPrice", {
        original: formatDailyPrice(price.basePrice, language),
        current: formatDailyPrice(price.finalPrice, language),
        percent: price.discountPercent,
      })
    : t("bookingCalendar.dayPrice", {
        price: formatDailyPrice(price.finalPrice, language),
      });

  return (
    <DayButton
      {...props}
      className={[
        props.className,
        "booking-calendar__day-button",
        hasPromotion && !isDisabled
          ? "booking-calendar__day-button--promotion"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={
        isDisabled
          ? props["aria-label"]
          : `${props["aria-label"] ?? ""}. ${priceDescription}`
      }
    >
      <span className="booking-calendar__day-number">
        {props.day.date.getDate()}
      </span>

      {!isDisabled && (
        <span className="booking-calendar__day-prices" aria-hidden="true">
          {hasPromotion && (
            <span className="booking-calendar__old-price">
              {formatDailyPrice(price.basePrice, language)}
            </span>
          )}

          <span className="booking-calendar__current-price">
            {formatDailyPrice(price.finalPrice, language)}
          </span>
        </span>
      )}
    </DayButton>
  );
}

export default function BookingCalendar({
  initialRange,
  onConfirm,
}: BookingCalendarProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? "pl";
  const calendarLocale = language === "en" ? enGB : pl;

  const [range, setRange] = useState<DateRange | undefined>(initialRange);

  const [hoverDate, setHoverDate] = useState<Date | null>(null);

  const [hasMinNightsError, setHasMinNightsError] = useState(false);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const hasCompleteRange = Boolean(range?.from && range?.to);

  // Podgląd podczas wybierania zakresu
  const previewNights =
    range?.from && !range.to && hoverDate
      ? getNights(range.from, hoverDate)
      : null;

  const hasValidPreview = previewNights !== null && previewNights >= MIN_NIGHTS;

  // Cena wybranego pobytu dla jednego domku
  const stayPrice =
    range?.from && range?.to ? getStayPrice(range.from, range.to) : null;

  function handleDayClick(day: Date) {
    // Początek nowego zakresu
    if (!range?.from || range.to) {
      setRange({ from: day, to: undefined });
      setHoverDate(null);
      setHasMinNightsError(false);
      return;
    }

    const nights = getNights(range.from, day);

    if (nights <= 0) {
      setRange({ from: day, to: undefined });
      setHoverDate(null);
      setHasMinNightsError(false);
      return;
    }

    if (nights < MIN_NIGHTS) {
      setHasMinNightsError(true);
      setHoverDate(day);
      return;
    }

    setRange({
      from: range.from,
      to: day,
    });

    setHoverDate(null);
    setHasMinNightsError(false);
  }

  function handleClear() {
    setRange(undefined);
    setHoverDate(null);
    setHasMinNightsError(false);
  }

  function handleConfirm() {
    if (!range?.from || !range?.to) return;

    onConfirm(range);
  }

  return (
    <div
      className="booking-calendar"
      id="booking-calendar"
      role="region"
      aria-label={t("bookingCalendar.ariaLabel")}
    >
      <div className="booking-calendar__body">
        <DayPicker
          mode="range"
          locale={calendarLocale}
          weekStartsOn={1}
          numberOfMonths={2}
          pagedNavigation
          showOutsideDays={false}
          startMonth={new Date(today.getFullYear(), today.getMonth())}
          disabled={{ before: today }}
          selected={range}
          onSelect={() => {
            // Zakresem sterujemy przez handleDayClick.
          }}
          onDayClick={(day, modifiers) => {
            if (modifiers.disabled || modifiers.hidden) return;

            handleDayClick(day);
          }}
          onDayMouseEnter={(day, modifiers) => {
            if (modifiers.disabled || !range?.from || range.to) {
              return;
            }

            setHoverDate(day);
          }}
          onDayMouseLeave={() => setHoverDate(null)}
          modifiers={{
            promotion: (day) => getDailyPrice(day).discountPercent > 0,

            preview: (day) => {
              if (!range?.from || range.to || !hoverDate || !hasValidPreview) {
                return false;
              }

              return day >= range.from && day <= hoverDate;
            },

            previewStart: (day) =>
              Boolean(
                range?.from &&
                !range.to &&
                hasValidPreview &&
                isSameDay(day, range.from),
              ),

            previewEnd: (day) =>
              Boolean(
                hoverDate &&
                !range?.to &&
                hasValidPreview &&
                isSameDay(day, hoverDate),
              ),
          }}
          modifiersClassNames={{
            promotion: "booking-calendar__promotion",
            preview: "booking-calendar__preview",
            previewStart: "booking-calendar__preview-start",
            previewEnd: "booking-calendar__preview-end",
          }}
          components={{
            DayButton: CalendarDayButton,

            Chevron: ({ orientation }) =>
              orientation === "left" ? (
                <ChevronLeft size={20} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <ChevronRight size={20} strokeWidth={1.8} aria-hidden="true" />
              ),
          }}
        />

        {/* Legenda cen */}
        <div className="booking-calendar__legend">
          <span className="booking-calendar__legend-item">
            <span className="booking-calendar__legend-dot" aria-hidden="true" />
            {t("bookingCalendar.promotion")}
          </span>

          <span className="booking-calendar__legend-description">
            {t("bookingCalendar.pricePerNight")}
          </span>
        </div>

        {/* Błąd minimalnego pobytu */}
        {hasMinNightsError && (
          <p className="booking-calendar__error" role="alert">
            {t("bookingCalendar.minNightsError", {
              count: MIN_NIGHTS,
            })}
          </p>
        )}

        {/* Podgląd liczby noclegów */}
        {!hasMinNightsError && previewNights !== null && previewNights > 0 && (
          <p
            className={`booking-calendar__preview-info ${
              previewNights < MIN_NIGHTS
                ? "booking-calendar__preview-info--invalid"
                : ""
            }`}
          >
            {previewNights < MIN_NIGHTS
              ? t("bookingCalendar.minNights", {
                  count: MIN_NIGHTS,
                })
              : t("bookingCalendar.nights", {
                  count: previewNights,
                })}
          </p>
        )}

        {/* Podsumowanie ceny wybranych dat */}
        {stayPrice && (
          <div className="booking-calendar__price-summary">
            <div className="booking-calendar__price-summary-info">
              <strong>{t("bookingCalendar.stayPrice")}</strong>

              <span>
                {t("bookingCalendar.nights", {
                  count: stayPrice.nights,
                })}
                {" · "}
                {t("bookingCalendar.oneCottage")}
              </span>
            </div>

            <div className="booking-calendar__price-summary-values">
              {stayPrice.discountTotal > 0 && (
                <span className="booking-calendar__price-before">
                  {formatPrice(stayPrice.baseTotal, language)}
                </span>
              )}

              <strong>{formatPrice(stayPrice.finalTotal, language)}</strong>
            </div>

            {stayPrice.discountTotal > 0 && (
              <p className="booking-calendar__savings">
                {t("bookingCalendar.youSave", {
                  amount: formatPrice(stayPrice.discountTotal, language),
                })}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Dolny pasek */}
      <div className="booking-calendar__footer">
        <button
          type="button"
          className="booking-calendar__clear"
          onClick={handleClear}
        >
          {t("bookingCalendar.clear")}
        </button>

        <button
          type="button"
          className="booking-calendar__confirm"
          onClick={handleConfirm}
          disabled={!hasCompleteRange}
        >
          {t("bookingCalendar.confirm")}
        </button>
      </div>
    </div>
  );
}
