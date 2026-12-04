import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nombre muy corto").max(80),
  email: z.string().trim().toLowerCase().email("Email inválido"),
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .max(72, "Máximo 72 caracteres"),
  phone: z.string().trim().min(6).max(30).optional(),
  businessName: z.string().trim().max(120).optional(),
  address: z
    .object({
      street: z.string().trim().optional(),
      city: z.string().trim().optional(),
      zone: z.string().trim().optional(),
      notes: z.string().trim().optional(),
    })
    .optional(),
  // Checkbox "Soy mayor de edad" obligatorio
  confirmAdult: z.literal(true, {
    errorMap: () => ({ message: "Debes confirmar que eres mayor de edad" }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email inválido"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});
