import { env } from "../config/env.js";

export function notFound(req, res) {
  res.status(404).json({ message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // Email duplicado u otro índice único de Mongo
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0] ?? "campo";
    return res.status(409).json({ message: `Ya existe un registro con ese ${field}` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "ID inválido" });
  }

  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((item) => ({ field: item.path, message: item.message }));
    return res.status(400).json({ message: "Datos inválidos", details });
  }

  if (err.name === "MongoServerError" && err.code === 121) {
    return res.status(400).json({ message: "El documento no cumple con las reglas de la base de datos" });
  }

  const status = err.statusCode ?? 500;
  const body = { message: err.isOperational ? err.message : "Error interno del servidor" };
  if (err.details) body.details = err.details;

  if (status === 500) console.error(err);
  res.status(status).json(body);
}
