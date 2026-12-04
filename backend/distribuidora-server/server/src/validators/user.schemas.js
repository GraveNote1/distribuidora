import { z } from "zod";
import { CUSTOMER_TYPES } from "../models/User.js";

const addressSchema = z
  .object({
    street: z.string().trim().max(120),
    city: z.string().trim().max(80),
    zone: z.string().trim().max(80),
    notes: z.string().trim().max(300),
  })
  .partial();

// Campos que el propio cliente puede editar (email y rol NO).
const profileFields = z.object({
  name: z.string().trim().min(2, "Nombre muy corto").max(80),
  phone: z.string().trim().max(30),
  businessName: z.string().trim().max(120),
  address: addressSchema,
});

const atLeastOne = (o) => Object.keys(o).length > 0;
const atLeastOneMsg = "Envía al menos un campo para actualizar";

export const updateProfileSchema = profileFields
  .partial()
  .refine(atLeastOne, atLeastOneMsg);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresa tu contraseña actual"),
    newPassword: z.string().min(8, "Mínimo 8 caracteres").max(72),
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "La nueva contraseña debe ser distinta a la actual",
    path: ["newPassword"],
  });

// Lo que puede editar el admin: lo mismo + campos de gestión.
export const adminUpdateCustomerSchema = profileFields
  .extend({
    customerType: z.enum(Object.values(CUSTOMER_TYPES)),
    isActive: z.boolean(),
    adminNotes: z.string().trim().max(1000),
  })
  .partial()
  .refine(atLeastOne, atLeastOneMsg);

export const listCustomersQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  customerType: z.enum(Object.values(CUSTOMER_TYPES)).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  sort: z.enum(["newest", "oldest", "name", "lastLogin"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
