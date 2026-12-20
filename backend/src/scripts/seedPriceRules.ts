
import "dotenv/config";
import mongoose from "mongoose";

import { connectDB } from "../config/db";
import PriceRuleModel from "../models/PriceRule";

const priceRules = [
  {
    code: "WEEKDAY",
    name: "Sunday - Thursday",
    daysOfWeek: [0, 1, 2, 3, 4],
    pricePerNight: 300,
    isActive: true,
  },
  {
    code: "WEEKEND",
    name: "Friday - Saturday",
    daysOfWeek: [5, 6],
    pricePerNight: 450,
    isActive: true,
  },
];

async function seedPriceRules(): Promise<void> {
  try {
    await connectDB();

    await PriceRuleModel.init();

    for (const rule of priceRules) {
      await PriceRuleModel.updateOne(
        { code: rule.code },
        {
          $set: {
            name: rule.name,
            daysOfWeek: rule.daysOfWeek,
          },
          $setOnInsert: {
            code: rule.code,
            pricePerNight: rule.pricePerNight,
            isActive: rule.isActive,
          },
        },
        {
          upsert: true,
          runValidators: true,
        },
      );
    }

    console.log("Price rules updated successfully");

    const rules = await PriceRuleModel.find().lean();

    console.table(
      rules.map((rule) => ({
        code: rule.code,
        name: rule.name,
        daysOfWeek: rule.daysOfWeek.join(", "),
        pricePerNight: rule.pricePerNight,
      })),
    );
  } catch (error) {
    console.error("Price rule seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void seedPriceRules();
