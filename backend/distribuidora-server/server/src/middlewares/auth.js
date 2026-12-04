import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

function extractToken(req) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return null;
}

async function resolveUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    return null;
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) return null;
  return user;
}

/** Exige sesión válida. */
export async function protect(req, _res, next) {
  const token = extractToken(req);
  if (!token) throw new AppError("No autenticado", 401);

  const user = await resolveUser(token);
  if (!user) throw new AppError("Sesión inválida o expirada", 401);

  req.user = user;
  next();
}

/**
 * Para rutas públicas que muestran más datos si hay sesión
 * (ej: el catálogo muestra precios solo a usuarios logueados).
 * Si no hay token o es inválido, sigue como visitante. Los errores de base
 * de datos sí se propagan para no ocultar una caída del servicio.
 */
export async function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (token) {
    req.user = (await resolveUser(token)) ?? undefined;
  }
  next();
}

export const restrictTo =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError("No tienes permiso para esta acción", 403);
    }
    next();
  };
