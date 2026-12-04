import * as profileService from "../services/profile.service.js";

export async function getProfile(req, res) {
  res.json({ user: req.user });
}

export async function updateProfile(req, res) {
  const user = await profileService.updateOwnProfile(req.user.id, req.body);
  res.json({ user });
}

export async function changePassword(req, res) {
  await profileService.changeOwnPassword(req.user.id, req.body);
  res.json({ message: "Contraseña actualizada" });
}
