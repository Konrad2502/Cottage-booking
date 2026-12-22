
import dotenv from "dotenv";
import mongoose from "mongoose";

import { connectDB } from "../config/db";
import CottageModel from "../models/Cottage";
import BookingModel from "../models/Booking";

dotenv.config();

async function seedAvailabilityDemo(): Promise<void> {
  try {
    await connectDB();

    // Pobieramy pierwszy aktywny domek.
    const cottage = await CottageModel.findOne({
      isActive: true,
    }).sort({ code: 1 });

    if (!cottage) {
      throw new Error("No active cottage found");
    }

    // Dodajemy przykładową potwierdzoną rezerwację.
    await BookingModel.updateOne(
      {
        bookingCode: "AVAILABILITY-DEMO-001",
      },
      {
        $setOnInsert: {
          bookingCode: "AVAILABILITY-DEMO-001",
          checkIn: "2027-01-10",
          checkOut: "2027-01-14",
          cottageIds: [cottage._id],
          status: "confirmed",
        },
      },
      {
        upsert: true,
        runValidators: true,
      },
    );

    console.log(
      "Availability demo booking created successfully",
    );
  } catch (error) {
    console.error("Availability demo seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void seedAvailabilityDemo();
