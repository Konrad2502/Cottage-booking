
import CottageModel from "../models/Cottage";
import BookingModel from "../models/Booking";

type AvailabilityResult = {
  checkIn: string;
  checkOut: string;
  nights: number;
  totalCottages: number;
  availableCottages: number;
  requestedCottages: number;
  isAvailable: boolean;
};

export class InvalidAvailabilityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidAvailabilityError";
  }
}

function parseDate(dateKey: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new InvalidAvailabilityError(
      "Date must use YYYY-MM-DD format",
    );
  }

  const date = new Date(`${dateKey}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateKey
  ) {
    throw new InvalidAvailabilityError(
      "Invalid calendar date",
    );
  }

  return date;
}

export async function checkAvailability(
  checkIn: string,
  checkOut: string,
  requestedCottages: number,
): Promise<AvailabilityResult> {
  const from = parseDate(checkIn);
  const to = parseDate(checkOut);

  const nights = Math.round(
    (to.getTime() - from.getTime()) /
      (24 * 60 * 60 * 1000),
  );

  if (nights < 2) {
    throw new InvalidAvailabilityError(
      "Minimum stay is 2 nights",
    );
  }

  if (nights > 365) {
    throw new InvalidAvailabilityError(
      "Maximum stay is 365 nights",
    );
  }

  if (
    !Number.isInteger(requestedCottages) ||
    requestedCottages < 1 ||
    requestedCottages > 3
  ) {
    throw new InvalidAvailabilityError(
      "Requested cottages must be between 1 and 3",
    );
  }

  // Pobieramy aktywne fizyczne domki.
  const cottages = await CottageModel.find({
    isActive: true,
  }).lean();

  const now = new Date();

  // Pobieramy rezerwacje nachodzące na wybrany pobyt.
  const blockingBookings = await BookingModel.find({
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },

    $or: [
      {
        status: "confirmed",
      },
      {
        status: "pending",
        holdExpiresAt: { $gt: now },
      },
    ],
  })
    .select("cottageIds")
    .lean();

  // Zbieramy identyfikatory zajętych domków.
  const occupiedIds = new Set(
    blockingBookings.flatMap((booking) =>
      booking.cottageIds.map((id) => id.toString()),
    ),
  );

  // Liczymy wyłącznie aktywne i niezajęte domki.
  const availableCottages = cottages.filter(
    (cottage) =>
      !occupiedIds.has(cottage._id.toString()),
  ).length;

  return {
    checkIn,
    checkOut,
    nights,
    totalCottages: cottages.length,
    availableCottages,
    requestedCottages,
    isAvailable:
      availableCottages >= requestedCottages,
  };
}
