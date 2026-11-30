
export type BookingFieldName =
  | "firstName"
  | "lastName"
  | "email"
  | "phoneCode"
  | "phone"
  | "companyName"
  | "companyNip"
  | "companyStreet"
  | "companyPostal"
  | "companyCity"
  | "companyCountry";

export type BookingFormValues = Record<BookingFieldName, string>;

// Początkowe wartości formularza
export const initialBookingValues: BookingFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phoneCode: "+48",
  phone: "",
  companyName: "",
  companyNip: "",
  companyStreet: "",
  companyPostal: "",
  companyCity: "",
  companyCountry: "Polska",
};

// Wymagane pola osobowe
export const personalFields: BookingFieldName[] = [
  "firstName",
  "lastName",
  "email",
  "phoneCode",
  "phone",
];

// Wymagane pola firmy — tylko przy fakturze
export const companyFields: BookingFieldName[] = [
  "companyName",
  "companyNip",
  "companyStreet",
  "companyPostal",
  "companyCity",
  "companyCountry",
];

// Klucze tłumaczeń dla pustych pól
const requiredErrorKeys: Record<BookingFieldName, string> = {
  firstName: "bookingForm.validation.firstNameRequired",
  lastName: "bookingForm.validation.lastNameRequired",
  email: "bookingForm.validation.emailRequired",
  phoneCode: "bookingForm.validation.phoneCodeRequired",
  phone: "bookingForm.validation.phoneRequired",
  companyName: "bookingForm.validation.companyNameRequired",
  companyNip: "bookingForm.validation.companyNipRequired",
  companyStreet: "bookingForm.validation.companyStreetRequired",
  companyPostal: "bookingForm.validation.companyPostalRequired",
  companyCity: "bookingForm.validation.companyCityRequired",
  companyCountry: "bookingForm.validation.companyCountryRequired",
};

// Podstawowe sprawdzenie formatu e-maila
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Zwracamy klucz błędu lub pusty string
export function validateBookingField(
  field: BookingFieldName,
  value: string,
): string {
  const trimmedValue = value.trim();

  // 1. Pole wymagane
  if (!trimmedValue) {
    return requiredErrorKeys[field];
  }

  // 2. Format adresu e-mail
  if (field === "email" && !emailPattern.test(trimmedValue)) {
    return "bookingForm.validation.invalidEmail";
  }

  // 3. Pozostałe pola bez dodatkowej walidacji
  return "";
}
