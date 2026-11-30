import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import type { DateRange } from "@daypicker/react";

import { CalendarDays, ChevronDown } from "lucide-react";

import BookingCalendar from "../BookingCalendar/BookingCalendar";

import GuestSelector, {
  type CottageGuests,
} from "../GuestSelector/GuestSelector";

import "./BookingSearch.scss";

// Rodzaj otwartego popupu
type ActivePopup = "calendar" | "guests" | null;

// Props otrzymywane z App.tsx
type BookingSearchProps = {
  selectedDates?: DateRange;
  selectedCottages: CottageGuests[];
  onConfirmDates: (range: DateRange) => void;
  onConfirmGuests: (cottages: CottageGuests[]) => void;
};

const MAX_COTTAGES = 3;

// Dane testowe — później pobierzemy je z backendu
const availableCottages = 3;

// Formatowanie daty zależnie od języka
function formatDate(date: Date, language: string): string {
  const locale = language === "en" ? "en-GB" : "pl-PL";

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function BookingSearch({
  selectedDates,
  selectedCottages,
  onConfirmDates,
  onConfirmGuests,
}: BookingSearchProps) {
  const { t, i18n } = useTranslation();

  // Aktualny język
  const language = i18n.resolvedLanguage ?? "pl";

  // Który popup jest obecnie otwarty?
  const [activePopup, setActivePopup] = useState<ActivePopup>(null);

  // Pozycja przyciemnionego tła
  const [backdropTop, setBackdropTop] = useState(0);

  // Referencje do elementów
  const searchRef = useRef<HTMLElement | null>(null);
  const calendarRef = useRef<HTMLDivElement | null>(null);
  const guestsRef = useRef<HTMLDivElement | null>(null);

  const isCalendarOpen = activePopup === "calendar";
  const isGuestsOpen = activePopup === "guests";

  // Suma dorosłych ze wszystkich domków
  const totalAdults = selectedCottages.reduce(
    (sum, cottage) => sum + cottage.adults,
    0,
  );

  // Suma dzieci ze wszystkich domków
  const totalChildren = selectedCottages.reduce(
    (sum, cottage) => sum + cottage.children,
    0,
  );

  // Liczba wybranych domków
  const cottageCount = selectedCottages.length;

  // Obsługa popupów
  useEffect(() => {
    if (activePopup === null) return;

    function updateBackdropPosition() {
      if (!searchRef.current) return;

      const rect = searchRef.current.getBoundingClientRect();

      setBackdropTop(Math.max(0, rect.bottom));
    }

    function handleClickOutside(event: PointerEvent) {
      const activeRef = activePopup === "calendar" ? calendarRef : guestsRef;

      if (
        activeRef.current &&
        !activeRef.current.contains(event.target as Node)
      ) {
        setActivePopup(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActivePopup(null);
      }
    }

    updateBackdropPosition();

    window.addEventListener("resize", updateBackdropPosition);

    window.addEventListener("scroll", updateBackdropPosition, {
      passive: true,
    });

    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", updateBackdropPosition);
      window.removeEventListener("scroll", updateBackdropPosition);
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePopup]);

  // Otwieranie i zamykanie popupu
  function handleTogglePopup(popup: Exclude<ActivePopup, null>) {
    setActivePopup((previous) => (previous === popup ? null : popup));
  }

  // Zatwierdzenie wybranych dat
  function handleConfirmDates(range: DateRange) {
    onConfirmDates(range);
    setActivePopup(null);
  }

  // Zatwierdzenie wybranych gości
  function handleConfirmGuests(cottages: CottageGuests[]) {
    onConfirmGuests(cottages);
    setActivePopup(null);
  }

  return (
    <>
      {/* WSPÓLNY OVERLAY */}
      {activePopup !== null &&
        createPortal(
          <div
            className="booking-search__backdrop"
            style={{ top: backdropTop }}
            aria-hidden="true"
            onPointerDown={() => setActivePopup(null)}
          />,
          document.body,
        )}

      <section
        ref={searchRef}
        className={`booking-search ${
          activePopup !== null ? "booking-search--open" : ""
        }`}
        aria-label={t("bookingSearch.searchLabel")}
      >
        {/* WYBÓR DAT */}
        <div className="booking-search__calendar-wrapper" ref={calendarRef}>
          <button
            type="button"
            className={`booking-search__field ${
              isCalendarOpen ? "booking-search__field--active" : ""
            }`}
            aria-label={t("bookingSearch.selectDates")}
            aria-expanded={isCalendarOpen}
            aria-controls={isCalendarOpen ? "booking-calendar" : undefined}
            onClick={() => handleTogglePopup("calendar")}
          >
            <span className="booking-search__text">
              {selectedDates?.from && selectedDates?.to
                ? `${formatDate(selectedDates.from, language)} – ${formatDate(selectedDates.to, language)}`
                : t("bookingSearch.selectDates")}
            </span>

            <CalendarDays size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>

          {isCalendarOpen && (
            <BookingCalendar
              initialRange={selectedDates}
              onConfirm={handleConfirmDates}
            />
          )}
        </div>

        {/* WYBÓR GOŚCI */}
        <div className="booking-search__guests-wrapper" ref={guestsRef}>
          <button
            type="button"
            className={`booking-search__field ${
              isGuestsOpen ? "booking-search__field--active" : ""
            }`}
            aria-label={t("bookingSearch.selectGuests")}
            aria-expanded={isGuestsOpen}
            aria-controls={isGuestsOpen ? "guest-selector" : undefined}
            onClick={() => handleTogglePopup("guests")}
          >
            <span className="booking-search__text">
              <strong>
                {totalAdults} ×{" "}
                {t("bookingSearch.adults", {
                  count: totalAdults,
                })}
              </strong>
              , {totalChildren} ×{" "}
              {t("bookingSearch.children", {
                count: totalChildren,
              })}
              {cottageCount > 1 && (
                <>
                  , {cottageCount} ×{" "}
                  {t("bookingSearch.cottages", {
                    count: cottageCount,
                  })}
                </>
              )}
            </span>

            <ChevronDown size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>

          {isGuestsOpen && (
            <GuestSelector
              initialCottages={selectedCottages}
              availableCottages={Math.min(MAX_COTTAGES, availableCottages)}
              onConfirm={handleConfirmGuests}
            />
          )}
        </div>
      </section>
    </>
  );
}
