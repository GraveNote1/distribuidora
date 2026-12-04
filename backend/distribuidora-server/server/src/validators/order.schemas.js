import { z } from "zod";
import { ORDER_STATUSES } from "../models/Order.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "ID inválido");

export const createOrderSchema = z.object({
  items: z.array(z.object({ variantId: objectId, quantity: z.number().int().min(1).max(200) })).min(1).max(50),
  paymentMethod: z.enum(["online", "on_delivery"]),
  deliveryAddress: z.object({
    street: z.string().trim().min(2).max(120),
    city: z.string().trim().min(2).max(80),
    zone: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(300).optional(),
  }),
});

export const adminOrdersQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  status: z.enum(Object.values(ORDER_STATUSES)).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const ordersExportQuerySchema = z.object({
  period: z.enum(["month", "year"]),
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12).optional(),
}).superRefine((value, context) => {
  if (value.period === "month" && !value.month) {
    context.addIssue({ code: "custom", path: ["month"], message: "Elegí un mes para exportar" });
  }
});
