import { z } from "zod";

const id = z.string().regex(/^[a-f\d]{24}$/i, "ID inválido");
const nonEmpty = (data) => Object.keys(data).length > 0;
const atLeastOne = "Envía al menos un campo para actualizar";

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  active: z.boolean().optional(),
});
export const categoryUpdateSchema = categoryCreateSchema.partial().refine(nonEmpty, atLeastOne);
export const catalogListQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  category: id.optional(),
  active: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const publicCatalogQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  category: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().max(80).optional(),
  category: id,
  description: z.string().trim().max(2000).optional(),
  image: z.string().trim().max(1000).optional(),
  active: z.boolean().optional(),
});
export const productUpdateSchema = productCreateSchema.partial().refine(nonEmpty, atLeastOne);

export const variantCreateSchema = z.object({
  sku: z.string().trim().min(1).max(50),
  label: z.string().trim().min(1).max(120),
  packSize: z.number().int().min(2).max(200).optional(),
  packType: z.enum(["Caja", "Pack"]).optional(),
  price: z.number().finite().min(0).max(1_000_000_000),
  priceWholesale: z.number().finite().min(0).max(1_000_000_000).optional(),
  active: z.boolean().optional(),
});
export const variantUpdateSchema = variantCreateSchema.partial().refine(nonEmpty, atLeastOne);
export const stockAdjustmentSchema = z.object({
  delta: z.number().int().min(-1_000_000).max(1_000_000).refine((value) => value !== 0),
  reason: z.string().trim().min(3).max(300),
});
