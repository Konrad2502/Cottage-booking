
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import { connectDB } from "../config/db";
import CottageModel from "../models/Cottage";
import BookingModel from "../models/Booking";
import ReservationMutexModel from "../models/ReservationMutex";

// Termin przeznaczony wyłącznie do testu.
const CHECK_IN = "2028-06-10";
const CHECK_OUT = "2028-06-14";

const PORT = process.env.PORT ?? "3001";
const BASE_URL = `http://127.0.0.1:${PORT}`;

// Zapisujemy wyłącznie kody utworzone przez ten test,
// aby bezpiecznie usunąć jego dane.
const createdBookingCodes: string[] = [];

type HoldResponse = {
  bookingCode?: string;
  message?: string;
  status?: string;
  cottages?: number;
};

type AvailabilityResponse = {
  totalCottages: number;
  availableCottages: number;
  isAvailable: boolean;
};

async function sendHoldRequest(
  clientName: string,
): Promise<{
  clientName: string;
  status: number;
  body: HoldResponse;
}> {
  const response = await fetch(
    `${BASE_URL}/api/bookings/hold`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        checkIn: CHECK_IN,
        checkOut: CHECK_OUT,
        cottages: 3,
      }),
    },
  );

  const body = (await response.json()) as HoldResponse;

  return {
    clientName,
    status: response.status,
    body,
  };
}

async function verifyAvailability(): Promise<void> {
  const params = new URLSearchParams({
    checkIn: CHECK_IN,
    checkOut: CHECK_OUT,
    cottages: "3",
  });

  const response = await fetch(
    `${BASE_URL}/api/availability?${params.toString()}`,
  );

  assert.equal(response.status, 200);

  const result =
    (await response.json()) as AvailabilityResponse;

  assert.equal(result.totalCottages, 3);
  assert.equal(result.availableCottages, 0);
  assert.equal(result.isAvailable, false);

  console.log(
    "GET availability: 0 free cottages - OK",
  );
}

async function runConcurrencyTest(): Promise<void> {
  try {
    // Ten test może wykonywać się wyłącznie lokalnie.
    if (
      process.env.NODE_ENV === "production" ||
      process.env.ENABLE_DEV_BOOKING_HOLDS !== "true"
    ) {
      throw new Error(
        "Development booking holds must be enabled",
      );
    }

    await connectDB();

    // Upewniamy się, że są dokładnie 3 aktywne domki.
    const cottageCount =
      await CottageModel.countDocuments({
        isActive: true,
      });

    assert.equal(
      cottageCount,
      3,
      "Test requires exactly 3 active cottages",
    );

    // Sprawdzamy, czy dokument kontrolny istnieje.
    const mutex = await ReservationMutexModel.exists({
      _id: "global",
    });

    assert.ok(
      mutex,
      "Reservation mutex is not initialized",
    );

    // Nie możemy nadpisać ani zajmować terminu,
    // w którym istnieją prawdziwe aktywne rezerwacje.
    const existingBookings =
      await BookingModel.countDocuments({
        checkIn: { $lt: CHECK_OUT },
        checkOut: { $gt: CHECK_IN },
        $or: [
          { status: "confirmed" },
          {
            status: "pending",
            holdExpiresAt: { $gt: new Date() },
          },
        ],
      });

    assert.equal(
      existingBookings,
      0,
      "Selected dates are already occupied. Choose another test period.",
    );

    console.log("\nStarting concurrency test...");
    console.log(
      `Dates: ${CHECK_IN} - ${CHECK_OUT}`,
    );

    // Najważniejszy moment:
    // Nie ma tutaj await pomiędzy wywołaniami.
    // Dwa żądania startują niemal jednocześnie.
    const results = await Promise.all([
      sendHoldRequest("Client A"),
      sendHoldRequest("Client B"),
    ]);

    // Zapamiętujemy kody do późniejszego usunięcia.
    // Robimy to PRZED sprawdzaniem oczekiwanych statusów.
    for (const result of results) {
      console.log(
        `${result.clientName}: ${result.status}`,
        result.body,
      );

      if (
        result.status === 201 &&
        typeof result.body.bookingCode === "string"
      ) {
        createdBookingCodes.push(
          result.body.bookingCode,
        );
      }
    }

    const statuses = results
      .map((result) => result.status)
      .sort((a, b) => a - b);

    // Dokładnie jedno żądanie musi wygrać.
    assert.deepEqual(
      statuses,
      [201, 409],
      "Expected one 201 and one 409",
    );

    assert.equal(
      createdBookingCodes.length,
      1,
      "Exactly one booking must be created",
    );

    // Sprawdzamy dokument bezpośrednio w MongoDB.
    const booking = await BookingModel.findOne({
      bookingCode: createdBookingCodes[0],
    }).lean();

    assert.ok(
      booking,
      "Created booking not found in MongoDB",
    );

    assert.equal(booking.status, "pending");
    assert.equal(booking.checkIn, CHECK_IN);
    assert.equal(booking.checkOut, CHECK_OUT);

    assert.equal(
      booking.cottageIds.length,
      3,
      "Booking should contain 3 cottages",
    );

    const uniqueCottageIds = new Set(
      booking.cottageIds.map((id) => id.toString()),
    );

    assert.equal(
      uniqueCottageIds.size,
      3,
      "Cottage IDs must be unique",
    );

    assert.ok(
      booking.holdExpiresAt &&
        booking.holdExpiresAt > new Date(),
      "Booking hold should still be active",
    );

    console.log(
      "\nMongoDB: exactly one test booking with 3 cottages - OK",
    );

    // Dodatkowo sprawdzamy publiczny odczyt dostępności.
    await verifyAvailability();

    console.log(
      "\nSUCCESS: No double booking detected.",
    );
  } catch (error) {
    console.error("\nTEST FAILED:", error);
    process.exitCode = 1;
  } finally {
    try {
      if (
        mongoose.connection.readyState === 1 &&
        createdBookingCodes.length > 0
      ) {
        // Usuwamy tylko dokumenty utworzone
        // przez ten test, nadal w statusie pending.
        const cleanup = await BookingModel.deleteMany({
          bookingCode: {
            $in: createdBookingCodes,
          },
          checkIn: CHECK_IN,
          checkOut: CHECK_OUT,
          status: "pending",
        });

        console.log(
          `Cleaned up ${cleanup.deletedCount} test booking(s).`,
        );

        if (
          cleanup.deletedCount !==
          createdBookingCodes.length
        ) {
          console.error(
            "Cleanup incomplete. Inspect test bookings in Atlas.",
          );
          process.exitCode = 1;
        }
      }
    } catch (error) {
      console.error("Cleanup failed:", error);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  }
}

void runConcurrencyTest();
