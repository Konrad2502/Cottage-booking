
import { Router } from "express";

import { createHold } from "../controllers/bookingController";

const router = Router();

router.post("/hold", createHold);

export default router;
