import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as ctrl from "../controllers/profile.controller.js";
import { protect } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { changePasswordSchema, updateProfileSchema } from "../validators/user.schemas.js";

const router = Router();
router.use(protect);

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Demasiados intentos, espera unos minutos" },
});

router.get("/", ctrl.getProfile);
router.patch("/", validate(updateProfileSchema), ctrl.updateProfile);
router.patch("/password", passwordLimiter, validate(changePasswordSchema), ctrl.changePassword);

export default router;
