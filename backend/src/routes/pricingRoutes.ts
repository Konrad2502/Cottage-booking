
import { Router } from "express";

import { getStayPrice } from "../controllers/pricingController";

const router = Router();

// GET /api/pricing/stay
router.get("/stay", getStayPrice);

export default router;
