
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import pricingRoutes from "./routes/pricingRoutes";

dotenv.config();

const app = express();

// Zezwalamy na połączenia z naszego frontendu
app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ??
      "http://localhost:5173",
  }),
);

// Obsługa JSON
app.use(express.json());

// Sprawdzanie działania serwera
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Cottage Booking API is running",
  });
});

// Rejestracja tras związanych z cenami
app.use("/api/pricing", pricingRoutes);

export default app;
