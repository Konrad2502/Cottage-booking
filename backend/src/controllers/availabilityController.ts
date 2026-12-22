
import type { Request, Response } from "express";

import {
  checkAvailability,
  InvalidAvailabilityError,
} from "../services/availabilityService";

export const getAvailability = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { checkIn, checkOut, cottages } = req.query;

  // Walidujemy parametry zapytania.
  if (
    typeof checkIn !== "string" ||
    typeof checkOut !== "string" ||
    typeof cottages !== "string" ||
    !/^\d+$/.test(cottages)
  ) {
    res.status(400).json({
      message:
        "checkIn, checkOut and cottages are required",
    });
    return;
  }

  try {
    const result = await checkAvailability(
      checkIn,
      checkOut,
      Number(cottages),
    );

    res.status(200).json(result);
  } catch (error) {
    if (error instanceof InvalidAvailabilityError) {
      res.status(400).json({
        message: error.message,
      });
      return;
    }

    console.error("Availability error:", error);

    res.status(500).json({
      message: "Failed to check availability",
    });
  }
};
