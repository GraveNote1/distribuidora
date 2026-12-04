import { Router } from "express";
import * as ctrl from "../controllers/order.controller.js";
import { protect } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createOrderSchema, ordersExportQuerySchema } from "../validators/order.schemas.js";
import { z } from "zod";
import { AppError } from "../utils/AppError.js";

const router = Router();
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) });

router.use(protect);
router.get("/me", validate(querySchema, "query"), ctrl.listMine);
router.get("/export", validate(ordersExportQuerySchema, "query"), ctrl.exportMine);
router.delete("/cleanup", ctrl.archiveMineClosed);
router.post("/", validate(createOrderSchema), ctrl.create);
router.delete("/:id", (req, _res, next) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return next(new AppError("ID de pedido inválido", 400));
  next();
}, ctrl.archiveMine);
router.get("/:id", (req, _res, next) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return next(new AppError("ID de pedido inválido", 400));
  next();
}, ctrl.getMine);

export default router;
