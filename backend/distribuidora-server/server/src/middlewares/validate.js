import { AppError } from "../utils/AppError.js";

/**
 * validate(schema)          -> valida y reemplaza req.body
 * validate(schema, "query") -> valida req.query y deja el resultado en req.validatedQuery
 */
export const validate =
  (schema, source = "body") =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      throw new AppError("Datos inválidos", 400, details);
    }
    if (source === "query") req.validatedQuery = result.data;
    else req[source] = result.data;
    next();
  };
