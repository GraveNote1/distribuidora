import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User, ROLES } from "../models/User.js";

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME || "Administrador";

if (!email || !password || password.length < 12) {
  console.error("Define ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 12 caracteres) en el .env");
  process.exit(1);
}

try {
  await connectDB();
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.role = ROLES.ADMIN;
    existing.isActive = true;
    if (!existing.ageConfirmedAt) existing.ageConfirmedAt = new Date();
    await existing.save();
    console.log("Cuenta promovida/actualizada como admin.");
  } else {
    await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: ROLES.ADMIN,
      ageConfirmedAt: new Date(),
    });
    console.log("Admin creado.");
  }
} catch (error) {
  console.error("No se pudo crear el admin:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
