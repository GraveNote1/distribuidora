import * as authService from "../services/auth.service.js";

export async function register(req, res) {
  const { user, token } = await authService.registerCustomer(req.body);
  res.status(201).json({ user, token });
}

export async function login(req, res) {
  const { user, token } = await authService.loginUser(req.body);
  res.json({ user, token });
}

export async function me(req, res) {
  res.json({ user: req.user });
}
