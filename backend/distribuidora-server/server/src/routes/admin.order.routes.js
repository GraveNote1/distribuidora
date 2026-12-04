import { Router } from "express";
import * as ctrl from "../controllers/admin.order.controller.js";
import { protect, restrictTo } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { ROLES } from "../models/User.js";
import { adminOrdersQuerySchema, ordersExportQuerySchema } from "../validators/order.schemas.js";
import { AppError } from "../utils/AppError.js";
import { z } from "zod";

const router = Router();
const paramsSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) });

router.use(protect, restrictTo(ROLES.ADMIN));
router.get("/", validate(adminOrdersQuerySchema, "query"), ctrl.list);
router.get("/export", validate(ordersExportQuerySchema, "query"), ctrl.exportOrders);
router.delete("/cleanup", ctrl.archiveClosed);
router.delete("/:id", (req, _res, next) => {
  const result = paramsSchema.safeParse(req.params);
  if (!result.success) return next(new AppError("ID de pedido inválido", 400));
  next();
}, ctrl.archive);
router.get("/:id", (req, _res, next) => {
  const result = paramsSchema.safeParse(req.params);
  if (!result.success) return next(new AppError("ID de pedido inválido", 400));
  next();
}, ctrl.getOne);

export default router;
