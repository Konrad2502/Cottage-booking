
import type { Request, Response } from "express";

import {
  calculateStayPrice,
  InvalidStayError,
} from "../services/pricingService";

export const getStayPrice = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { checkIn, checkOut } = req.query;

  // Sprawdzamy, czy otrzymaliśmy dwie daty
  if (
    typeof checkIn !== "string" ||
    typeof checkOut !== "string"
  ) {
    res.status(400).json({
      message:
        "checkIn and checkOut must be date strings",
    });

    return;
  }

  try {
    // Wywołujemy logikę biznesową
    const result = await calculateStayPrice(
      checkIn,
      checkOut,
    );

    // Zwracamy obliczoną cenę
    res.status(200).json(result);
  } catch (error) {
    // Niepoprawne dane użytkownika
    if (error instanceof InvalidStayError) {
      res.status(400).json({
        message: error.message,
      });

      return;
    }

    // Nieoczekiwany błąd serwera
    console.error("Pricing error:", error);

    res.status(500).json({
      message: "Failed to calculate stay price",
    });
  }
};
