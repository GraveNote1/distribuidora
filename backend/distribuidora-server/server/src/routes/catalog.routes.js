import { Router } from "express";
import * as ctrl from "../controllers/catalog.controller.js";
import { optionalAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { publicCatalogQuerySchema } from "../validators/catalog.schemas.js";

const router = Router();

router.get("/categories", ctrl.categories);
router.get("/products", optionalAuth, validate(publicCatalogQuerySchema, "query"), ctrl.products);

export default router;
