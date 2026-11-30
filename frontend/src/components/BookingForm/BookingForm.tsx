import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import {
  initialBookingValues,
  personalFields,
  companyFields,
  validateBookingField,
  type BookingFieldName,
  type BookingFormValues,
} from "./validation";

import "./BookingForm.scss";

type BookingFormProps = {
  hasAcceptedTerms: boolean;
  formMessage: string;
  onAcceptTerms: (accepted: boolean) => void;
  onSubmit: () => void;
};

const arrivalHours = [
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
  "23:00",
];

// Wartości pozostają stałe niezależnie od języka.
const countries = [
  { value: "Polska", key: "poland" },
  { value: "Wielka Brytania", key: "unitedKingdom" },
  { value: "Niemcy", key: "germany" },
  { value: "Czechy", key: "czechia" },
  { value: "Inne", key: "other" },
];

export default function BookingForm({
  hasAcceptedTerms,
  formMessage,
  onAcceptTerms,
  onSubmit,
}: BookingFormProps) {
  const { t } = useTranslation();

  // Referencja do formularza
  const formRef = useRef<HTMLFormElement>(null);

  // Wartości formularza
  const [values, setValues] = useState<BookingFormValues>(initialBookingValues);

  // Błędy pokazujemy dopiero po próbie wysłania
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Opcjonalna faktura
  const [wantsInvoice, setWantsInvoice] = useState(false);

  // Aktualizacja wartości pola
  function handleFieldChange(field: BookingFieldName, value: string) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Klucz błędu widocznego po próbie wysłania
  function getVisibleErrorKey(field: BookingFieldName): string {
    if (!hasSubmitted) {
      return "";
    }

    if (!wantsInvoice && companyFields.includes(field)) {
      return "";
    }

    return validateBookingField(field, values[field]);
  }

  // Wspólne właściwości inputów
  function getFieldProps(field: BookingFieldName) {
    const errorKey = getVisibleErrorKey(field);

    return {
      name: field,
      value: values[field],

      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        handleFieldChange(field, event.target.value);
      },

      "aria-invalid": Boolean(errorKey),

      "aria-describedby": errorKey ? `${field}-error` : undefined,
    };
  }

  // Komunikat błędu pod polem
  function renderError(field: BookingFieldName) {
    const errorKey = getVisibleErrorKey(field);

    if (!errorKey) return null;

    return (
      <p className="booking-form__error" id={`${field}-error`}>
        {t(errorKey)}
      </p>
    );
  }

  // Walidacja po kliknięciu Rezerwuj
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setHasSubmitted(true);

    // Wymagana akceptacja warunków
    if (!hasAcceptedTerms) {
      return;
    }

    // Dane firmy wymagane tylko przy fakturze
    const fieldsToValidate: BookingFieldName[] = wantsInvoice
      ? [...personalFields, ...companyFields]
      : personalFields;

    // Pierwsze niepoprawne pole
    const firstInvalidField = fieldsToValidate.find(
      (field) => validateBookingField(field, values[field]) !== "",
    );

    if (firstInvalidField) {
      const input = formRef.current?.querySelector<HTMLElement>(
        `[name="${firstInvalidField}"]`,
      );

      input?.focus();
      return;
    }

    // Wszystkie wymagane pola są poprawne
    onSubmit();
  }

  return (
    <section className="booking-form" aria-labelledby="booking-form-title">
      <h2 className="booking-form__title" id="booking-form-title">
        {t("bookingForm.title")}
      </h2>

      <form
        ref={formRef}
        id="booking-checkout-form"
        className="booking-form__form"
        onSubmit={handleSubmit}
        noValidate
      >
        {/* DANE OSOBOWE */}
        <section className="booking-form__card">
          <h3 className="booking-form__section-title">
            {t("bookingForm.personalDetails")}
          </h3>

          <div className="booking-form__grid">
            {/* Imię */}
            <div className="booking-form__field">
              <label htmlFor="booking-first-name">
                {t("bookingForm.firstName")} *
              </label>

              <input
                id="booking-first-name"
                type="text"
                autoComplete="given-name"
                required
                {...getFieldProps("firstName")}
              />

              {renderError("firstName")}
            </div>

            {/* Nazwisko */}
            <div className="booking-form__field">
              <label htmlFor="booking-last-name">
                {t("bookingForm.lastName")} *
              </label>

              <input
                id="booking-last-name"
                type="text"
                autoComplete="family-name"
                required
                {...getFieldProps("lastName")}
              />

              {renderError("lastName")}
            </div>

            {/* E-mail */}
            <div className="booking-form__field">
              <label htmlFor="booking-email">{t("bookingForm.email")} *</label>

              <input
                id="booking-email"
                type="email"
                autoComplete="email"
                required
                {...getFieldProps("email")}
              />

              {renderError("email")}
            </div>

            {/* Telefon */}
            <div className="booking-form__field">
              <label htmlFor="booking-phone">{t("bookingForm.phone")} *</label>

              <div className="booking-form__phone">
                {/* Numer kierunkowy */}
                <div className="booking-form__phone-code">
                  <label
                    htmlFor="booking-phone-code"
                    className="booking-form__sr-only"
                  >
                    {t("bookingForm.phoneCode")}
                  </label>

                  <input
                    id="booking-phone-code"
                    type="text"
                    inputMode="tel"
                    autoComplete="tel-country-code"
                    placeholder="+48"
                    required
                    {...getFieldProps("phoneCode")}
                  />
                </div>

                {/* Numer telefonu */}
                <input
                  id="booking-phone"
                  type="tel"
                  autoComplete="tel-national"
                  inputMode="tel"
                  placeholder={t("bookingForm.phonePlaceholder")}
                  required
                  {...getFieldProps("phone")}
                />
              </div>

              {renderError("phoneCode")}
              {renderError("phone")}
            </div>
          </div>
        </section>

        {/* FAKTURA */}
        <section className="booking-form__invoice">
          <label className="booking-form__checkbox-label">
            <input
              type="checkbox"
              name="wantsInvoice"
              checked={wantsInvoice}
              onChange={(event) => setWantsInvoice(event.target.checked)}
            />

            <span>{t("bookingForm.invoice")}</span>
          </label>

          <p className="booking-form__hint">{t("bookingForm.invoiceHint")}</p>
        </section>

        {/* DANE FIRMY */}
        {wantsInvoice && (
          <section className="booking-form__card">
            <h3 className="booking-form__section-title">
              {t("bookingForm.companyDetails")}
            </h3>

            <div className="booking-form__grid">
              {/* Nazwa firmy */}
              <div className="booking-form__field">
                <label htmlFor="company-name">
                  {t("bookingForm.companyName")} *
                </label>

                <input
                  id="company-name"
                  type="text"
                  autoComplete="organization"
                  required
                  {...getFieldProps("companyName")}
                />

                {renderError("companyName")}
              </div>

              {/* NIP */}
              <div className="booking-form__field">
                <label htmlFor="company-nip">
                  {t("bookingForm.companyNip")} *
                </label>

                <input
                  id="company-nip"
                  type="text"
                  required
                  {...getFieldProps("companyNip")}
                />

                {renderError("companyNip")}
              </div>

              {/* Ulica */}
              <div className="booking-form__field">
                <label htmlFor="company-street">
                  {t("bookingForm.companyStreet")} *
                </label>

                <input
                  id="company-street"
                  type="text"
                  autoComplete="street-address"
                  required
                  {...getFieldProps("companyStreet")}
                />

                {renderError("companyStreet")}
              </div>

              {/* Kod pocztowy */}
              <div className="booking-form__field">
                <label htmlFor="company-postal">
                  {t("bookingForm.companyPostal")} *
                </label>

                <input
                  id="company-postal"
                  type="text"
                  autoComplete="postal-code"
                  required
                  {...getFieldProps("companyPostal")}
                />

                {renderError("companyPostal")}
              </div>

              {/* Miejscowość */}
              <div className="booking-form__field">
                <label htmlFor="company-city">
                  {t("bookingForm.companyCity")} *
                </label>

                <input
                  id="company-city"
                  type="text"
                  required
                  {...getFieldProps("companyCity")}
                />

                {renderError("companyCity")}
              </div>

              {/* Państwo */}
              <div className="booking-form__field">
                <label htmlFor="company-country">
                  {t("bookingForm.companyCountry")} *
                </label>

                <select
                  id="company-country"
                  required
                  {...getFieldProps("companyCountry")}
                >
                  {countries.map((country) => (
                    <option key={country.value} value={country.value}>
                      {t(`bookingForm.countries.${country.key}`)}
                    </option>
                  ))}
                </select>

                {renderError("companyCountry")}
              </div>
            </div>
          </section>
        )}

        {/* DODATKOWE ŻYCZENIA */}
        <section className="booking-form__card">
          <h3 className="booking-form__section-title">
            {t("bookingForm.additionalRequests")}
          </h3>

          <div className="booking-form__field booking-form__field--time">
            <label htmlFor="arrival-hour">{t("bookingForm.arrivalHour")}</label>

            <select id="arrival-hour" name="arrivalHour" defaultValue="16:00">
              {arrivalHours.map((hour) => (
                <option key={hour} value={hour}>
                  {hour}
                </option>
              ))}
            </select>
          </div>

          <div className="booking-form__field">
            <label htmlFor="booking-requests">
              {t("bookingForm.requests")}
            </label>

            <textarea
              id="booking-requests"
              name="requests"
              rows={5}
              placeholder={t("bookingForm.requestsPlaceholder")}
            />
          </div>
        </section>

        {/* WARUNKI REZERWACJI */}
        <section className="booking-form__terms">
          <h3 className="booking-form__section-title">
            {t("bookingForm.bookingTerms")}
          </h3>

          <label className="booking-form__terms-label">
            <input
              type="checkbox"
              name="acceptTerms"
              checked={hasAcceptedTerms}
              onChange={(event) => onAcceptTerms(event.target.checked)}
              required
            />

            <span>
              {t("bookingForm.termsBefore")}{" "}
              <strong>{t("bookingForm.termsHighlight")}</strong>{" "}
              {t("bookingForm.termsAfter")}
            </span>
          </label>
        </section>

        {/* KOMUNIKAT DEMONSTRACYJNY */}
        {formMessage && (
          <p className="booking-form__feedback" role="status">
            {formMessage === "bookingForm.demoSuccess"
              ? t("bookingForm.demoSuccess")
              : formMessage}
          </p>
        )}

        <p className="booking-form__required-note">
          {t("bookingForm.requiredNote")}
        </p>
      </form>
    </section>
  );
}
