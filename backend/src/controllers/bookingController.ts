
import type { Request, Response } from "express";

import {
  createBookingHold,
  BookingInputError,
  BookingUnavailableError,
} from "../services/bookingService";

export const createHold = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { checkIn, checkOut, cottages } = req.body ?? {};

  if (
    typeof checkIn !== "string" ||
    typeof checkOut !== "string" ||
    typeof cottages !== "number"
  ) {
    res.status(400).json({
      message:
        "checkIn, checkOut and numeric cottages are required",
    });
    return;
  }

  try {
    const result = await createBookingHold({
      checkIn,
      checkOut,
      cottages,
    });

    res.status(201).json(result);
  } catch (error) {
    if (error instanceof BookingInputError) {
      res.status(400).json({
        message: error.message,
      });
      return;
    }

    if (error instanceof BookingUnavailableError) {
      res.status(409).json({
        message: error.message,
      });
      return;
    }

    console.error("Create booking hold error:", error);

    res.status(500).json({
      message: "Failed to create booking hold",
    });
  }
};
