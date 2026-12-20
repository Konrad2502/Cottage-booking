
import { Schema, model } from "mongoose";

type PriceRule = {
  code: string;
  name: string;
  daysOfWeek: number[];
  pricePerNight: number;
  isActive: boolean;
};

const priceRuleSchema = new Schema<PriceRule>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    daysOfWeek: {
      type: [Number],
      required: true,
      validate: {
        validator: (days: number[]) =>
          days.length > 0 &&
          new Set(days).size === days.length &&
          days.every(
            (day) =>
              Number.isInteger(day) &&
              day >= 0 &&
              day <= 6,
          ),
        message: "Invalid days of week",
      },
    },

    pricePerNight: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Price must be an integer",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const PriceRuleModel = model<PriceRule>(
  "PriceRule",
  priceRuleSchema,
);

export default PriceRuleModel;
