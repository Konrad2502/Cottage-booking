
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  calculateStayPrice,
  InvalidStayError,
} from "../src/services/pricingService";

// Tworzymy mocki funkcji find() z trzech modeli.
// vi.hoisted pozwala wykorzystać je w vi.mock().
const mocks = vi.hoisted(() => ({
  priceRuleFind: vi.fn(),
  specialPriceFind: vi.fn(),
  promotionFind: vi.fn(),
}));

// Zastępujemy prawdziwe modele Mongoose.
// Testy nie będą wykonywać zapytań do MongoDB.
vi.mock("../src/models/PriceRule", () => ({
  default: {
    find: mocks.priceRuleFind,
  },
}));

vi.mock("../src/models/SpecialPrice", () => ({
  default: {
    find: mocks.specialPriceFind,
  },
}));

vi.mock("../src/models/Promotion", () => ({
  default: {
    find: mocks.promotionFind,
  },
}));

// Standardowe reguły naszego cennika.
const standardRules = [
  {
    code: "WEEKDAY",
    daysOfWeek: [0, 1, 2, 3, 4],
    pricePerNight: 300,
    isActive: true,
  },
  {
    code: "WEEKEND",
    daysOfWeek: [5, 6],
    pricePerNight: 450,
    isActive: true,
  },
];

// Ustawiamy odpowiedzi, które normalnie
// otrzymalibyśmy z MongoDB przez Mongoose.
function setMockData(
  rules: unknown[] = standardRules,
  specialPrices: unknown[] = [],
  promotions: unknown[] = [],
): void {
  mocks.priceRuleFind.mockReturnValue({
    lean: async () => rules,
  });

  mocks.specialPriceFind.mockReturnValue({
    lean: async () => specialPrices,
  });

  mocks.promotionFind.mockReturnValue({
    lean: async () => promotions,
  });
}

describe("calculateStayPrice", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setMockData();
  });

  it("oblicza cenę pobytu z dniami powszednimi i weekendem", async () => {
    const result = await calculateStayPrice(
      "2026-12-17",
      "2026-12-21",
    );

    expect(result.nights).toBe(4);
    expect(result.baseTotal).toBe(1500);
    expect(result.discountTotal).toBe(0);
    expect(result.finalTotal).toBe(1500);
  });

  it("nalicza 300 zł za niedzielę", async () => {
    const result = await calculateStayPrice(
      "2026-12-19",
      "2026-12-21",
    );

    // Sobota 450 zł + niedziela 300 zł
    expect(result.nights).toBe(2);
    expect(result.finalTotal).toBe(750);
  });

  it("nie nalicza ceny za dzień wyjazdu", async () => {
    const result = await calculateStayPrice(
      "2026-12-17",
      "2026-12-19",
    );

    expect(result.nights).toBe(2);
    expect(result.dailyPrices).toHaveLength(2);

    expect(
      result.dailyPrices.map((day) => day.date),
    ).toEqual([
      "2026-12-17",
      "2026-12-18",
    ]);

    expect(result.finalTotal).toBe(750);
  });

  it("zastępuje cenę standardową ceną specjalną", async () => {
    setMockData(standardRules, [
      {
        date: "2026-12-18",
        pricePerNight: 600,
        isActive: true,
      },
    ]);

    const result = await calculateStayPrice(
      "2026-12-17",
      "2026-12-21",
    );

    expect(result.baseTotal).toBe(1650);
    expect(result.finalTotal).toBe(1650);

    expect(result.dailyPrices[1].basePrice).toBe(600);
  });

  it("nalicza rabat procentowy od ceny specjalnej", async () => {
    setMockData(
      standardRules,
      [
        {
          date: "2026-12-18",
          pricePerNight: 600,
          isActive: true,
        },
      ],
      [
        {
          code: "TEST20",
          startDate: "2026-12-18",
          endDate: "2026-12-18",
          discountPercent: 20,
          isActive: true,
        },
      ],
    );

    const result = await calculateStayPrice(
      "2026-12-17",
      "2026-12-21",
    );

    expect(result.baseTotal).toBe(1650);
    expect(result.discountTotal).toBe(120);
    expect(result.finalTotal).toBe(1530);

    expect(result.dailyPrices[1]).toEqual({
      date: "2026-12-18",
      basePrice: 600,
      discountPercent: 20,
      finalPrice: 480,
    });
  });

  it("odrzuca pobyt krótszy niż dwie noce", async () => {
    await expect(
      calculateStayPrice("2026-12-17", "2026-12-18"),
    ).rejects.toThrow("Minimum stay is 2 nights");
  });

  it("odrzuca nieistniejącą datę", async () => {
    await expect(
      calculateStayPrice("2026-02-30", "2026-03-04"),
    ).rejects.toBeInstanceOf(InvalidStayError);
  });

  it("odrzuca datę wyjazdu wcześniejszą niż przyjazd", async () => {
    await expect(
      calculateStayPrice("2026-12-21", "2026-12-17"),
    ).rejects.toThrow("Minimum stay is 2 nights");
  });

  it("odrzuca pobyt dłuższy niż 365 nocy", async () => {
    await expect(
      calculateStayPrice("2027-01-01", "2028-01-03"),
    ).rejects.toThrow("Maximum stay is 365 nights");
  });

  it("zgłasza błąd, gdy brakuje reguły cenowej", async () => {
    setMockData([]);

    await expect(
      calculateStayPrice("2026-12-17", "2026-12-21"),
    ).rejects.toThrow("Expected one price rule");
  });

  it("odrzuca nakładające się promocje", async () => {
    setMockData(
      standardRules,
      [],
      [
        {
          code: "PROMO10",
          startDate: "2026-12-17",
          endDate: "2026-12-20",
          discountPercent: 10,
          isActive: true,
        },
        {
          code: "PROMO20",
          startDate: "2026-12-18",
          endDate: "2026-12-19",
          discountPercent: 20,
          isActive: true,
        },
      ],
    );

    await expect(
      calculateStayPrice("2026-12-17", "2026-12-21"),
    ).rejects.toThrow("Overlapping promotions");
  });
});
