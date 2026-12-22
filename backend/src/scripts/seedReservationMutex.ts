
import dotenv from "dotenv";
import mongoose from "mongoose";

import { connectDB } from "../config/db";
import ReservationMutexModel from "../models/ReservationMutex";

dotenv.config();

async function seedReservationMutex(): Promise<void> {
  try {
    await connectDB();

    await ReservationMutexModel.updateOne(
      { _id: "global" },
      {
        $setOnInsert: {
          version: 0,
        },
      },
      { upsert: true },
    );

    console.log("Reservation mutex initialized");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void seedReservationMutex();
