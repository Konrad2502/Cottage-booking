
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import pricingRoutes from "./routes/pricingRoutes";
import availabilityRoutes from "./routes/availabilityRoutes";
import bookingRoutes from "./routes/bookingRoutes";

dotenv.config();

const app = express();

// Middleware
app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ??
      "http://localhost:5173",
  }),
);

app.use(express.json({ limit: "20kb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Cottage Booking API is running",
  });
});

// Pricing API
app.use("/api/pricing", pricingRoutes);

// Availability API
app.use("/api/availability", availabilityRoutes);

// Booking API - diagnostics
console.log("NODE_ENV:", process.env.NODE_ENV);

console.log(
  "ENABLE_DEV_BOOKING_HOLDS:",
  process.env.ENABLE_DEV_BOOKING_HOLDS,
);

// Booking routes enabled only in development
if (
  process.env.NODE_ENV !== "production" &&
  process.env.ENABLE_DEV_BOOKING_HOLDS === "true"
) {
  console.log("Booking routes registered!");

  app.use("/api/bookings", bookingRoutes);
} else {
  console.log("Booking routes DISABLED!");
}

export default app;
