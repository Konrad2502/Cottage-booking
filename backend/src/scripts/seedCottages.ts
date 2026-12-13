
import dotenv from "dotenv";
import mongoose from "mongoose";

import { connectDB } from "../config/db";
import Cottage from "../models/Cottage";

dotenv.config();

const cottages = [
  {
    code: "COTTAGE-1",
    name: "Domek 1",
    isActive: true,
  },
  {
    code: "COTTAGE-2",
    name: "Domek 2",
    isActive: true,
  },
  {
    code: "COTTAGE-3",
    name: "Domek 3",
    isActive: true,
  },
];

async function seedCottages(): Promise<void> {
  try {
    await connectDB();

    await Cottage.init();

    for (const cottage of cottages) {
      await Cottage.updateOne(
        { code: cottage.code },
        {
          $setOnInsert: cottage,
        },
        {
          upsert: true,
        },
      );
    }

    const count = await Cottage.countDocuments();

    console.log(
      `Cottage seed completed. Total cottages: ${count}`,
    );
  } catch (error) {
    console.error("Cottage seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void seedCottages();
