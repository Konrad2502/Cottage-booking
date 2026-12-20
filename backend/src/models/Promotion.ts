
import { Schema, model } from "mongoose";

type Promotion = {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  discountPercent: number;
  isActive: boolean;
};

// Sprawdza, czy data naprawdę istnieje,
// np. odrzuca 2026-02-30.
function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  );
}

const promotionSchema = new Schema<Promotion>(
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

    startDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDate,
        message: "Invalid promotion start date",
      },
    },

    endDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDate,
        message: "Invalid promotion end date",
      },
    },

    discountPercent: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: "Discount must be an integer",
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

// Sprawdza kolejność dat.
promotionSchema.path("endDate").validate(function (value: string) {
  return !this.startDate || value >= this.startDate;
}, "End date must not be earlier than start date");

const PromotionModel = model<Promotion>(
  "Promotion",
  promotionSchema,
);

export default PromotionModel;
