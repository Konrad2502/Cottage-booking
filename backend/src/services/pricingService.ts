
import PriceRuleModel from "../models/PriceRule";
import SpecialPriceModel from "../models/SpecialPrice";
import PromotionModel from "../models/Promotion";

type DailyPrice = {
  date: string;
  basePrice: number;
  discountPercent: number;
  finalPrice: number;
};

type StayPrice = {
  checkIn: string;
  checkOut: string;
  nights: number;
  dailyPrices: DailyPrice[];
  baseTotal: number;
  discountTotal: number;
  finalTotal: number;
};

// Błąd dotyczący nieprawidłowych dat pobytu
export class InvalidStayError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidStayError";
  }
}

// Sprawdza datę w formacie YYYY-MM-DD
function parseDate(dateKey: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new InvalidStayError(
      "Date must use YYYY-MM-DD format",
    );
  }

  const date = new Date(`${dateKey}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateKey
  ) {
    throw new InvalidStayError("Invalid calendar date");
  }

  return date;
}

// Zamienia Date na YYYY-MM-DD
function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Przeliczanie złotych na grosze
function toGrosze(price: number): number {
  return Math.round(price * 100);
}

// Przeliczanie groszy na złote
function toZloty(grosze: number): number {
  return grosze / 100;
}

// Główna funkcja obliczająca cenę pobytu
export async function calculateStayPrice(
  checkIn: string,
  checkOut: string,
): Promise<StayPrice> {
  const from = parseDate(checkIn);
  const to = parseDate(checkOut);

  const nights = Math.round(
    (to.getTime() - from.getTime()) /
      (24 * 60 * 60 * 1000),
  );

  // Walidacja długości pobytu
  if (nights < 2) {
    throw new InvalidStayError(
      "Minimum stay is 2 nights",
    );
  }

  if (nights > 365) {
    throw new InvalidStayError(
      "Maximum stay is 365 nights",
    );
  }

  // Pobieramy aktualne ceny i promocje z MongoDB
  const [priceRules, specialPrices, promotions] =
    await Promise.all([
      PriceRuleModel.find({
        isActive: true,
      }).lean(),

      SpecialPriceModel.find({
        isActive: true,
        date: {
          $gte: checkIn,
          $lt: checkOut,
        },
      }).lean(),

      PromotionModel.find({
        isActive: true,
        startDate: { $lt: checkOut },
        endDate: { $gte: checkIn },
      }).lean(),
    ]);

  // Mapa cen specjalnych: data -> cena
  const specialPriceMap = new Map(
    specialPrices.map((item) => [
      item.date,
      item.pricePerNight,
    ]),
  );

  const dailyPrices: DailyPrice[] = [];

  let baseTotalGrosze = 0;
  let finalTotalGrosze = 0;

  // Obliczamy każdą noc osobno
  for (let index = 0; index < nights; index++) {
    const currentDate = new Date(from);

    currentDate.setUTCDate(
      currentDate.getUTCDate() + index,
    );

    const dateKey = toDateKey(currentDate);
    const dayOfWeek = currentDate.getUTCDay();

    // Szukamy standardowej reguły cenowej
    const matchingRules = priceRules.filter((rule) =>
      rule.daysOfWeek.includes(dayOfWeek),
    );

    if (matchingRules.length !== 1) {
      throw new Error(
        `Expected one price rule for ${dateKey}, found ${matchingRules.length}`,
      );
    }

    const standardPrice =
      matchingRules[0].pricePerNight;

    // Cena specjalna zastępuje standardową
    const basePrice =
      specialPriceMap.get(dateKey) ?? standardPrice;

    // Szukamy promocji obowiązującej w danym dniu
    const matchingPromotions = promotions.filter(
      (promotion) =>
        dateKey >= promotion.startDate &&
        dateKey <= promotion.endDate,
    );

    // Nie dopuszczamy do nałożenia dwóch promocji
    if (matchingPromotions.length > 1) {
      throw new Error(
        `Overlapping promotions for ${dateKey}`,
      );
    }

    const discountPercent =
      matchingPromotions[0]?.discountPercent ?? 0;

    // Obliczamy cenę po rabacie w groszach
    const baseGrosze = toGrosze(basePrice);

    const finalGrosze = Math.round(
      (baseGrosze * (100 - discountPercent)) / 100,
    );

    dailyPrices.push({
      date: dateKey,
      basePrice,
      discountPercent,
      finalPrice: toZloty(finalGrosze),
    });

    baseTotalGrosze += baseGrosze;
    finalTotalGrosze += finalGrosze;
  }

  return {
    checkIn,
    checkOut,
    nights,
    dailyPrices,
    baseTotal: toZloty(baseTotalGrosze),
    discountTotal: toZloty(
      baseTotalGrosze - finalTotalGrosze,
    ),
    finalTotal: toZloty(finalTotalGrosze),
  };
}
