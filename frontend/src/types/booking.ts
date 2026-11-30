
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
  cottagePrice: number;
  baliaDays: number;
  baliaPrice: number;
  total: number;
};
