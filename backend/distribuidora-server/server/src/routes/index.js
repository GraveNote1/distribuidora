import { Router } from "express";
import authRoutes from "./auth.routes.js";
import profileRoutes from "./profile.routes.js";
import adminCustomerRoutes from "./admin.customer.routes.js";
import catalogRoutes from "./catalog.routes.js";
import adminCatalogRoutes from "./admin.catalog.routes.js";
import adminOrderRoutes from "./admin.order.routes.js";
import orderRoutes from "./order.routes.js";
import paymentRoutes from "./payment.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.use("/auth", authRoutes);
router.use("/profile", profileRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/admin/customers", adminCustomerRoutes);
router.use("/admin/orders", adminOrderRoutes);
router.use("/admin", adminCatalogRoutes);
router.use("/", catalogRoutes);

export default router;
