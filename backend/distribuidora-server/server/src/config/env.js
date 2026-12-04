import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  CLIENT_URL: z.string().url().default("https://distribuidora31.vercel.app"),
  MONGODB_URI: z.string().min(1, "Falta MONGODB_URI"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET debe tener al menos 32 caracteres"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  MP_ACCESS_TOKEN: z.string().optional(),
  MP_WEBHOOK_SECRET: z.string().optional(),
  APP_URL: z.string().url().optional(),
  MP_RETURN_URL: z.string().url().optional(),
  MP_NOTIFICATION_URL: z.string().url().optional(),
  PAYMENT_RESERVATION_MINUTES: z.coerce.number().int().min(5).max(180).default(30),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Variables de entorno inválidas:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
