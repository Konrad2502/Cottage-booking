import type { DateRange } from "@daypicker/react";

import BookingSummary from "../BookingSummary/BookingSummary";
import BookingForm from "../BookingForm/BookingForm";
import CottageCard from "../CottageCard/CottageCard";
import WelcomeSection from "../WelcomeSection/WelecomeSection";

import type { CottageGuests } from "../GuestSelector/GuestSelector";

import type {
  CottageExtras,
  ExtraField,
  BookingLine,
  SaunaSession,
} from "../../types/booking";

import "./MainContent.scss";

type MainContentProps = {
  isSearchComplete: boolean;
  hasSelectedDates: boolean;
  hasConfirmedGuests: boolean;
  selectedCottages: CottageGuests[];
  selectedDates?: DateRange;
  nights: number;
  cottagePrice: number;
  isCottageSelected: boolean;

  extras: Record<number, CottageExtras>;
  saunaSessions: SaunaSession[];
  saunaTotal: number;

  bookingLines: BookingLine[];
  bookingTotal: number;

  isCheckoutStep: boolean;
  hasAcceptedTerms: boolean;
  formMessage: string;

  onSelectCottage: () => void;
  onExtraChange: (cottageId: number, field: ExtraField, change: number) => void;
  onAddSaunaSession: (session: SaunaSession) => void;
  onRemoveSaunaSession: (session: SaunaSession) => void;

  onNextStep: () => void;
  onBackFromCheckout: () => void;
  onBackToOffer: () => void;
  onAcceptTerms: (accepted: boolean) => void;
  onSubmitBooking: () => void;
};

export default function MainContent({
  isSearchComplete,
  hasSelectedDates,
  hasConfirmedGuests,
  selectedCottages,
  selectedDates,
  nights,
  cottagePrice,
  isCottageSelected,
  extras,
  saunaSessions,
  saunaTotal,
  bookingLines,
  bookingTotal,
  isCheckoutStep,
  hasAcceptedTerms,
  formMessage,
  onSelectCottage,
  onExtraChange,
  onAddSaunaSession,
  onRemoveSaunaSession,
  onNextStep,
  onBackFromCheckout,
  onBackToOffer,
  onAcceptTerms,
  onSubmitBooking,
}: MainContentProps) {
  // Wszystkie domki mają obecnie jednakowy cennik.
  // Pobieramy cenę jednego domku z pierwszej pozycji.
  const firstBookingLine = bookingLines[0];

  const cottageBasePrice = firstBookingLine?.cottageBasePrice ?? cottagePrice;

  const cottageDiscount = firstBookingLine?.cottageDiscount ?? 0;

  // Unikalny klucz dla wybranego terminu pobytu.
  // Zmiana dat spowoduje zresetowanie lokalnego stanu CottageCard.
  const cottageCardKey = [
    selectedDates?.from?.getTime() ?? "",
    selectedDates?.to?.getTime() ?? "",
  ].join("-");

  return (
    <main className="main-content">
      <div className="main-content__left">
        {!isSearchComplete ? (
          <WelcomeSection />
        ) : isCheckoutStep ? (
          <BookingForm
            hasAcceptedTerms={hasAcceptedTerms}
            formMessage={formMessage}
            onAcceptTerms={onAcceptTerms}
            onSubmit={onSubmitBooking}
          />
        ) : (
          <CottageCard
            key={cottageCardKey}
            selectedCottages={selectedCottages}
            selectedDates={selectedDates}
            nights={nights}
            price={cottagePrice}
            basePrice={cottageBasePrice}
            discount={cottageDiscount}
            isSelected={isCottageSelected}
            extras={extras}
            saunaSessions={saunaSessions}
            onSelect={onSelectCottage}
            onExtraChange={onExtraChange}
            onAddSaunaSession={onAddSaunaSession}
            onRemoveSaunaSession={onRemoveSaunaSession}
          />
        )}
      </div>

      <aside className="main-content__right">
        <BookingSummary
          isSearchComplete={isSearchComplete}
          hasSelectedDates={hasSelectedDates}
          hasConfirmedGuests={hasConfirmedGuests}
          selectedCottages={selectedCottages}
          selectedDates={selectedDates}
          nights={nights}
          isCottageSelected={isCottageSelected}
          bookingLines={bookingLines}
          bookingTotal={bookingTotal}
          saunaSessions={saunaSessions}
          saunaTotal={saunaTotal}
          isCheckoutStep={isCheckoutStep}
          hasAcceptedTerms={hasAcceptedTerms}
          onNextStep={onNextStep}
          onBackFromCheckout={onBackFromCheckout}
          onBackToOffer={onBackToOffer}
        />
      </aside>
    </main>
  );
}
