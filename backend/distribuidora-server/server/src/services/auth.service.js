import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User, ROLES } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

const SALT_ROUNDS = 12;

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function registerCustomer(data) {
  const { password, confirmAdult, ...profile } = data;

  const exists = await User.exists({ email: profile.email });
  if (exists) throw new AppError("Ese email ya está registrado", 409);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // El rol SIEMPRE es customer aquí; los admin se crean por script.
  const user = await User.create({
    ...profile,
    passwordHash,
    role: ROLES.CUSTOMER,
    ageConfirmedAt: new Date(),
  });

  return { user, token: signToken(user) };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");

  // Mismo mensaje si falla email o clave: no revelamos qué cuentas existen
  const invalid = new AppError("Email o contraseña incorrectos", 401);
  if (!user || !user.isActive) throw invalid;

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw invalid;

  user.lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { lastLoginAt: user.lastLoginAt });

  return { user, token: signToken(user) };
}
