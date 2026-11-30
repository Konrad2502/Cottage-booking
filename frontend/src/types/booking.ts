
export type CottageExtras = {
  baliaDays: number;
};

export type ExtraField = keyof CottageExtras;

export type SaunaSession = {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
};

export type BookingLine = {
  id: number;
  adults: number;
  children: number;

  // Cena pobytu przed promocją
  cottageBasePrice: number;

  // Łączna wartość rabatu na noclegi
  cottageDiscount: number;

  // Cena noclegów po promocji
  cottagePrice: number;

  // Prywatna balia
  baliaDays: number;
  baliaPrice: number;

  // Noclegi po rabacie + balia
  total: number;
};
