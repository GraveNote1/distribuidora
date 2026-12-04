import { Router } from "express";
import * as ctrl from "../controllers/payment.controller.js";

const router = Router();
router.post("/webhook", ctrl.webhook);
export default router;
