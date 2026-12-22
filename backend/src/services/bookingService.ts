
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import BookingModel from "../models/Booking";
import CottageModel from "../models/Cottage";
import ReservationMutexModel from "../models/ReservationMutex";

type CreateBookingHoldInput = {
  checkIn: string;
  checkOut: string;
  cottages: number;
};

type BookingHoldResult = {
  bookingCode: string;
  checkIn: string;
  checkOut: string;
  cottages: number;
  status: "pending";
  holdExpiresAt: Date;
};

export class BookingInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingInputError";
  }
}

export class BookingUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingUnavailableError";
  }
}

const HOLD_MINUTES = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BookingInputError(
      "Date must use YYYY-MM-DD format",
    );
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BookingInputError(
      "Invalid calendar date",
    );
  }

  return date;
}

function validateInput(
  input: CreateBookingHoldInput,
): void {
  const from = parseDate(input.checkIn);
  const to = parseDate(input.checkOut);

  const today = new Date().toISOString().slice(0, 10);

  if (input.checkIn < today) {
    throw new BookingInputError(
      "Check-in cannot be in the past",
    );
  }

  const nights = (to.getTime() - from.getTime()) / DAY_MS;

  if (nights < 2) {
    throw new BookingInputError(
      "Minimum stay is 2 nights",
    );
  }

  if (nights > 365) {
    throw new BookingInputError(
      "Maximum stay is 365 nights",
    );
  }

  if (
    !Number.isInteger(input.cottages) ||
    input.cottages < 1 ||
    input.cottages > 3
  ) {
    throw new BookingInputError(
      "Cottages must be between 1 and 3",
    );
  }
}

export async function createBookingHold(
  input: CreateBookingHoldInput,
): Promise<BookingHoldResult> {
  validateInput(input);

  // transaction() zatwierdza lub wycofuje
  // wszystkie operacje w ramach jednej sesji.
  return mongoose.connection.transaction(
    async (session): Promise<BookingHoldResult> => {
      // Wspólny zapis synchronizujący transakcje.
      const mutex =
        await ReservationMutexModel.findOneAndUpdate(
          { _id: "global" },
          { $inc: { version: 1 } },
          { new: true, session },
        );

      if (!mutex) {
        throw new Error(
          "Reservation mutex is not initialized",
        );
      }

      const cottages = await CottageModel.find({
        isActive: true,
      })
        .sort({ code: 1 })
        .session(session)
        .lean();

      const now = new Date();

      // Istotne: zapytanie działa w tej samej
      // transakcji co utworzenie blokady.
      const blockingBookings = await BookingModel.find({
        checkIn: { $lt: input.checkOut },
        checkOut: { $gt: input.checkIn },
        $or: [
          { status: "confirmed" },
          {
            status: "pending",
            holdExpiresAt: { $gt: now },
          },
        ],
      })
        .select("cottageIds")
        .session(session)
        .lean();

      const occupiedIds = new Set(
        blockingBookings.flatMap((booking) =>
          booking.cottageIds.map((id) =>
            id.toString(),
          ),
        ),
      );

      const freeCottages = cottages.filter(
        (cottage) =>
          !occupiedIds.has(cottage._id.toString()),
      );

      if (freeCottages.length < input.cottages) {
        throw new BookingUnavailableError(
          "Not enough cottages available",
        );
      }

      // Klient nie wybiera fizycznego domku.
      // Backend przydziela pierwsze wolne obiekty.
      const selectedCottages = freeCottages.slice(
        0,
        input.cottages,
      );

      const holdExpiresAt = new Date(
        Date.now() + HOLD_MINUTES * 60 * 1000,
      );

      const bookingCode = `HOLD-${randomUUID()}`;

      const booking = new BookingModel({
        bookingCode,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        cottageIds: selectedCottages.map(
          (cottage) => cottage._id,
        ),
        status: "pending",
        holdExpiresAt,
      });

      await booking.save({ session });

      return {
        bookingCode,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        cottages: selectedCottages.length,
        status: "pending",
        holdExpiresAt,
      };
    },
    {
      readPreference: "primary",
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
    },
  );
}
