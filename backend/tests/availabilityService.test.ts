
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  checkAvailability,
  InvalidAvailabilityError,
} from "../src/services/availabilityService";

// Mockujemy metody find() obu modeli.
const mocks = vi.hoisted(() => ({
  cottageFind: vi.fn(),
  bookingFind: vi.fn(),
}));

vi.mock("../src/models/Cottage", () => ({
  default: {
    find: mocks.cottageFind,
  },
}));

vi.mock("../src/models/Booking", () => ({
  default: {
    find: mocks.bookingFind,
  },
}));

type MockCottage = {
  _id: string;
  code: string;
  isActive: boolean;
};

type MockBooking = {
  cottageIds: string[];
};

// Trzy fizyczne domki.
// Używamy prostych ID, ponieważ w serwisie
// potrzebujemy tylko metody .toString().
const cottages: MockCottage[] = [
  {
    _id: "cottage-1",
    code: "COTTAGE-1",
    isActive: true,
  },
  {
    _id: "cottage-2",
    code: "COTTAGE-2",
    isActive: true,
  },
  {
    _id: "cottage-3",
    code: "COTTAGE-3",
    isActive: true,
  },
];

// Ustawiamy odpowiedzi imitujące wyniki Mongoose.
// Przekazujemy wyłącznie aktywne domki i rezerwacje,
// które w danym scenariuszu powinny blokować termin.
function setMockData(
  activeCottages: MockCottage[] = cottages,
  blockingBookings: MockBooking[] = [],
): void {
  mocks.cottageFind.mockReturnValue({
    lean: async () => activeCottages,
  });

  mocks.bookingFind.mockReturnValue({
    select: () => ({
      lean: async () => blockingBookings,
    }),
  });
}

describe("checkAvailability", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setMockData();
  });

  it("zwraca 3 wolne domki, gdy nie ma rezerwacji", async () => {
    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      2,
    );

    expect(result).toEqual({
      checkIn: "2027-01-10",
      checkOut: "2027-01-14",
      nights: 4,
      totalCottages: 3,
      availableCottages: 3,
      requestedCottages: 2,
      isAvailable: true,
    });
  });

  it("zwraca 2 wolne domki, gdy jeden jest zajęty", async () => {
    setMockData(cottages, [
      {
        cottageIds: ["cottage-1"],
      },
    ]);

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      2,
    );

    expect(result.totalCottages).toBe(3);
    expect(result.availableCottages).toBe(2);
    expect(result.isAvailable).toBe(true);
  });

  it("zwraca 0 wolnych domków, gdy wszystkie są zajęte", async () => {
    setMockData(cottages, [
      {
        cottageIds: [
          "cottage-1",
          "cottage-2",
          "cottage-3",
        ],
      },
    ]);

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      1,
    );

    expect(result.availableCottages).toBe(0);
    expect(result.isAvailable).toBe(false);
  });

  it("odrzuca prośbę o 3 domki, jeżeli dostępne są tylko 2", async () => {
    setMockData(cottages, [
      {
        cottageIds: ["cottage-1"],
      },
    ]);

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      3,
    );

    expect(result.availableCottages).toBe(2);
    expect(result.requestedCottages).toBe(3);
    expect(result.isAvailable).toBe(false);
  });

  it("pozwala na przyjazd w dniu wyjazdu poprzedniego klienta", async () => {
    // Poprzednia rezerwacja kończy się 14 stycznia.
    // Nowy klient przyjeżdża 14 stycznia.
    //
    // Poprawne zapytanie nie powinno traktować
    // dnia wyjazdu jako zajętej nocy.
    setMockData(cottages, []);

    const result = await checkAvailability(
      "2027-01-14",
      "2027-01-18",
      3,
    );

    expect(result.availableCottages).toBe(3);
    expect(result.isAvailable).toBe(true);

    expect(mocks.bookingFind).toHaveBeenCalledWith(
      expect.objectContaining({
        checkIn: {
          $lt: "2027-01-18",
        },
        checkOut: {
          $gt: "2027-01-14",
        },
      }),
    );
  });

  it("uwzględnia potwierdzone rezerwacje w zapytaniu", async () => {
    setMockData(cottages, [
      {
        cottageIds: ["cottage-1"],
      },
    ]);

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      3,
    );

    expect(result.availableCottages).toBe(2);

    expect(mocks.bookingFind).toHaveBeenCalledWith(
      expect.objectContaining({
        $or: expect.arrayContaining([
          {
            status: "confirmed",
          },
        ]),
      }),
    );
  });

  it("nie uwzględnia anulowanych rezerwacji w zapytaniu", async () => {
    // MongoDB ma zwrócić pustą listę,
    // ponieważ anulowane rezerwacje nie blokują terminu.
    setMockData(cottages, []);

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      3,
    );

    expect(result.availableCottages).toBe(3);

    const query = mocks.bookingFind.mock.calls[0][0];

    expect(query.$or).toEqual([
      {
        status: "confirmed",
      },
      {
        status: "pending",
        holdExpiresAt: {
          $gt: expect.any(Date),
        },
      },
    ]);
  });

  it("uwzględnia aktywną blokadę pending", async () => {
    setMockData(cottages, [
      {
        cottageIds: ["cottage-2"],
      },
    ]);

    const before = new Date();

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      3,
    );

    const after = new Date();

    expect(result.availableCottages).toBe(2);
    expect(result.isAvailable).toBe(false);

    const query = mocks.bookingFind.mock.calls[0][0];

    const pendingCondition = query.$or.find(
      (condition: { status: string }) =>
        condition.status === "pending",
    );

    expect(pendingCondition).toBeDefined();

    const checkedAt: Date =
      pendingCondition.holdExpiresAt.$gt;

    expect(checkedAt.getTime()).toBeGreaterThanOrEqual(
      before.getTime(),
    );

    expect(checkedAt.getTime()).toBeLessThanOrEqual(
      after.getTime(),
    );
  });

  it("nie blokuje domku po wygaśnięciu pending", async () => {
    // Mock zwraca [], tak jak MongoDB powinno zrobić
    // po zastosowaniu warunku holdExpiresAt > now.
    setMockData(cottages, []);

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      3,
    );

    expect(result.availableCottages).toBe(3);
    expect(result.isAvailable).toBe(true);

    expect(mocks.bookingFind).toHaveBeenCalledWith(
      expect.objectContaining({
        $or: expect.arrayContaining([
          {
            status: "pending",
            holdExpiresAt: {
              $gt: expect.any(Date),
            },
          },
        ]),
      }),
    );
  });

  it("nie oferuje nieaktywnego domku", async () => {
    setMockData(
      [
        cottages[0],
        cottages[1],
      ],
      [],
    );

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      3,
    );

    expect(result.totalCottages).toBe(2);
    expect(result.availableCottages).toBe(2);
    expect(result.isAvailable).toBe(false);

    expect(mocks.cottageFind).toHaveBeenCalledWith({
      isActive: true,
    });
  });

  it("nie liczy tego samego zajętego domku dwa razy", async () => {
    setMockData(cottages, [
      {
        cottageIds: ["cottage-1"],
      },
      {
        cottageIds: ["cottage-1"],
      },
    ]);

    const result = await checkAvailability(
      "2027-01-10",
      "2027-01-14",
      2,
    );

    expect(result.availableCottages).toBe(2);
    expect(result.isAvailable).toBe(true);
  });

  it("odrzuca nieistniejącą datę", async () => {
    await expect(
      checkAvailability(
        "2027-02-30",
        "2027-03-05",
        1,
      ),
    ).rejects.toBeInstanceOf(
      InvalidAvailabilityError,
    );
  });

  it("odrzuca pobyt krótszy niż 2 noce", async () => {
    await expect(
      checkAvailability(
        "2027-01-10",
        "2027-01-11",
        1,
      ),
    ).rejects.toThrow(
      "Minimum stay is 2 nights",
    );
  });

  it("odrzuca niepoprawną liczbę domków", async () => {
    for (const count of [0, 4, 1.5, NaN]) {
      await expect(
        checkAvailability(
          "2027-01-10",
          "2027-01-14",
          count,
        ),
      ).rejects.toThrow(
        "Requested cottages must be between 1 and 3",
      );
    }
  });
});
