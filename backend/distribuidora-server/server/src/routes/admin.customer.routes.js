import { Router } from "express";
import * as ctrl from "../controllers/customer.controller.js";
import { protect, restrictTo } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { ROLES } from "../models/User.js";
import {
  adminUpdateCustomerSchema,
  listCustomersQuerySchema,
} from "../validators/user.schemas.js";

const router = Router();
router.use(protect, restrictTo(ROLES.ADMIN));

router.get("/", validate(listCustomersQuerySchema, "query"), ctrl.list);
router.get("/:id", ctrl.getOne);
router.patch("/:id", validate(adminUpdateCustomerSchema), ctrl.update);
// No hay DELETE a propósito: se desactiva (isActive:false) para no perder
// el historial de pedidos del cliente.

export default router;
