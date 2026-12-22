
import { Schema, model } from "mongoose";
import type { Types } from "mongoose";

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "expired";

export type Booking = {
  bookingCode: string;
  checkIn: string;
  checkOut: string;
  cottageIds: Types.ObjectId[];
  status: BookingStatus;
  holdExpiresAt?: Date;
};

const bookingSchema = new Schema<Booking>(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    checkIn: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    checkOut: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    cottageIds: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "Cottage",
        },
      ],
      required: true,
      validate: {
        validator: (ids: Types.ObjectId[]) =>
          ids.length > 0 &&
          new Set(ids.map((id) => id.toString())).size ===
            ids.length,
        message:
          "Booking must contain unique cottage IDs",
      },
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "cancelled",
        "expired",
      ],
      required: true,
    },

   
holdExpiresAt: {
  type: Date,
  required: function (this: Booking) {
    return this.status === "pending";
  },
  default: undefined,
},

  },
  {
    timestamps: true,
  },
);

bookingSchema.index({
  status: 1,
  checkIn: 1,
  checkOut: 1,
});

const BookingModel = model<Booking>(
  "Booking",
  bookingSchema,
);

export default BookingModel;
