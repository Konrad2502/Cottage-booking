import { useState } from "react";
import { useTranslation } from "react-i18next";

import { DayPicker, type DateRange } from "@daypicker/react";
import { pl, enGB } from "@daypicker/react/locale";

import { ChevronLeft, ChevronRight } from "lucide-react";

import "@daypicker/react/style.css";
import "./BookingCalendar.scss";

type BookingCalendarProps = {
  initialRange?: DateRange;
  onConfirm: (range: DateRange) => void;
};

const MIN_NIGHTS = 2;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// Obliczanie liczby noclegów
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

export default function BookingCalendar({
  initialRange,
  onConfirm,
}: BookingCalendarProps) {
  const { t, i18n } = useTranslation();

  // Aktualny język
  const language = i18n.resolvedLanguage ?? "pl";

  // Lokalizacja kalendarza
  const calendarLocale = language === "en" ? enGB : pl;

  // Wybrany zakres
  const [range, setRange] = useState<DateRange | undefined>(initialRange);

  // Dzień pod kursorem
  const [hoverDate, setHoverDate] = useState<Date | null>(null);

  // Błąd minimalnej długości pobytu
  const [hasMinNightsError, setHasMinNightsError] = useState(false);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const hasCompleteRange = Boolean(range?.from && range?.to);

  // Liczba noclegów w podglądzie
  const previewNights =
    range?.from && !range.to && hoverDate
      ? getNights(range.from, hoverDate)
      : null;

  const hasValidPreview = previewNights !== null && previewNights >= MIN_NIGHTS;

  // Kliknięcie konkretnego dnia
  function handleDayClick(day: Date) {
    // Początek nowego zakresu
    if (!range?.from || range.to) {
      setRange({ from: day, to: undefined });
      setHoverDate(null);
      setHasMinNightsError(false);
      return;
    }

    const nights = getNights(range.from, day);

    // Kliknięcie wcześniejszej daty rozpoczyna nowy zakres
    if (nights <= 0) {
      setRange({ from: day, to: undefined });
      setHoverDate(null);
      setHasMinNightsError(false);
      return;
    }

    // Minimalnie 2 noce
    if (nights < MIN_NIGHTS) {
      setHasMinNightsError(true);
      setHoverDate(day);
      return;
    }

    // Poprawny zakres
    setRange({ from: range.from, to: day });
    setHoverDate(null);
    setHasMinNightsError(false);
  }

  // Czyszczenie wyboru
  function handleClear() {
    setRange(undefined);
    setHoverDate(null);
    setHasMinNightsError(false);
  }

  // Zatwierdzanie dat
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
            preview: "booking-calendar__preview",
            previewStart: "booking-calendar__preview-start",
            previewEnd: "booking-calendar__preview-end",
          }}
          components={{
            Chevron: ({ orientation }) =>
              orientation === "left" ? (
                <ChevronLeft size={20} strokeWidth={1.8} />
              ) : (
                <ChevronRight size={20} strokeWidth={1.8} />
              ),
          }}
        />

        {/* Błąd minimalnej liczby noclegów */}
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
      </div>

      {/* Przyciski akcji */}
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
