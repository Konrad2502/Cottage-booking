
import { Schema, model } from "mongoose";

type SpecialPrice = {
  date: string;
  pricePerNight: number;
  isActive: boolean;
};

const specialPriceSchema = new Schema<SpecialPrice>(
  {
    date: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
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

const SpecialPriceModel = model<SpecialPrice>(
  "SpecialPrice",
  specialPriceSchema,
);

export default SpecialPriceModel;
