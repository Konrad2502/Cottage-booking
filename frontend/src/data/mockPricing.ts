
export type DailyPrice = {
  date: string;
  basePrice: number;
  discountPercent: number;
  finalPrice: number;
};

export type StayPrice = {
  nights: number;
  baseTotal: number;
  finalTotal: number;
  discountTotal: number;
};

const WEEKDAY_PRICE = 300;
const WEEKEND_PRICE = 450;

// Dwie testowe daty promocyjne
const mockPromotions: Record<string, number> = {
  "2026-12-07": 20,
  "2026-12-08": 20,
};

// Lokalny klucz daty, np. 2026-12-07
export function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Cena konkretnej nocy
export function getDailyPrice(date: Date): DailyPrice {
  const dateKey = getDateKey(date);

  const dayOfWeek = date.getDay();

  // Niedziela = 0, piątek = 5, sobota = 6
  const isWeekend = [0, 5, 6].includes(dayOfWeek);

  const basePrice = isWeekend
    ? WEEKEND_PRICE
    : WEEKDAY_PRICE;

  const discountPercent = mockPromotions[dateKey] ?? 0;

  const finalPrice = Math.round(
    basePrice * (1 - discountPercent / 100),
  );

  return {
    date: dateKey,
    basePrice,
    discountPercent,
    finalPrice,
  };
}

// Cena całego pobytu dla jednego domku
export function getStayPrice(
  from: Date,
  to: Date,
): StayPrice {
  let baseTotal = 0;
  let finalTotal = 0;
  let nights = 0;

  const currentDate = new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate(),
  );

  const checkoutDate = new Date(
    to.getFullYear(),
    to.getMonth(),
    to.getDate(),
  );

  // Data wyjazdu nie jest kolejną płatną nocą.
  while (currentDate < checkoutDate) {
    const dailyPrice = getDailyPrice(currentDate);

    baseTotal += dailyPrice.basePrice;
    finalTotal += dailyPrice.finalPrice;
    nights += 1;

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return {
    nights,
    baseTotal,
    finalTotal,
    discountTotal: baseTotal - finalTotal,
  };
}
