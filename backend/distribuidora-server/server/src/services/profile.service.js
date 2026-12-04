import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { toUpdate } from "../utils/toUpdate.js";

export async function updateOwnProfile(userId, data) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: toUpdate(data) },
    { new: true, runValidators: true }
  );
  if (!user) throw new AppError("Usuario no encontrado", 404);
  return user;
}

export async function changeOwnPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new AppError("Usuario no encontrado", 404);

  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new AppError("La contraseña actual es incorrecta", 400);

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
}
