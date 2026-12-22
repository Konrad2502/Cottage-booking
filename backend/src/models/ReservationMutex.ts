
import { Schema, model } from "mongoose";

type ReservationMutex = {
  _id: string;
  version: number;
};

const reservationMutexSchema =
  new Schema<ReservationMutex>({
    _id: {
      type: String,
      required: true,
    },

    version: {
      type: Number,
      required: true,
      default: 0,
    },
  });

const ReservationMutexModel =
  model<ReservationMutex>(
    "ReservationMutex",
    reservationMutexSchema,
  );

export default ReservationMutexModel;
