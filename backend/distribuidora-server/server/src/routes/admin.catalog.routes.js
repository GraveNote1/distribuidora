import { Router } from "express";
import { z } from "zod";
import * as ctrl from "../controllers/admin.catalog.controller.js";
import { protect, restrictTo } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { ROLES } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import {
  categoryCreateSchema,
  categoryUpdateSchema,
  catalogListQuerySchema,
  productCreateSchema,
  productUpdateSchema,
  stockAdjustmentSchema,
  variantCreateSchema,
  variantUpdateSchema,
} from "../validators/catalog.schemas.js";

const router = Router();
const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const categoryParams = z.object({ id: objectId });
const resourceParams = z.object({ id: objectId });
const productParams = z.object({ productId: objectId });
const variantParams = z.object({ variantId: objectId });
const productVariantParams = z.object({ productId: objectId, variantId: objectId });
const movementQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

function validateParams(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) return next(new AppError("ID inválido", 400));
    next();
  };
}

router.use(protect, restrictTo(ROLES.ADMIN));

// Categorías
router.get("/categories", ctrl.listCategories);
router.post("/categories", validate(categoryCreateSchema), ctrl.createCategory);
router.get("/categories/:id", validateParams(categoryParams), ctrl.getCategory);
router.patch("/categories/:id", validateParams(categoryParams), validate(categoryUpdateSchema), ctrl.updateCategory);
router.delete("/categories/:id", validateParams(categoryParams), ctrl.deleteCategory);

// Productos
router.get("/products", validate(catalogListQuerySchema, "query"), ctrl.listProducts);
router.post("/products", validate(productCreateSchema), ctrl.createProduct);
router.get("/products/:id", validateParams(resourceParams), ctrl.getProduct);
router.patch("/products/:id", validateParams(resourceParams), validate(productUpdateSchema), ctrl.updateProduct);
router.delete("/products/:id", validateParams(resourceParams), ctrl.deleteProduct);

// Presentaciones y movimientos de stock
router.get("/products/:productId/variants", validateParams(productParams), ctrl.listVariants);
router.post("/products/:productId/variants", validateParams(productParams), validate(variantCreateSchema), ctrl.createVariant);
router.get("/products/:productId/variants/:variantId", validateParams(productVariantParams), ctrl.getVariant);
router.patch("/products/:productId/variants/:variantId", validateParams(productVariantParams), validate(variantUpdateSchema), ctrl.updateVariant);
router.delete("/products/:productId/variants/:variantId", validateParams(productVariantParams), ctrl.deleteVariant);
router.post("/variants/:variantId/stock", validateParams(variantParams), validate(stockAdjustmentSchema), ctrl.adjustStock);
router.get("/variants/:variantId/stock-movements", validateParams(variantParams), validate(movementQuery, "query"), ctrl.stockMovements);

export default router;
