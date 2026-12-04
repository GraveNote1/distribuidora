import * as orderService from "../services/order.service.js";

export async function create(req, res) {
  const result = await orderService.createOrder(req.user, req.body);
  res.status(201).json(result);
}

export async function listMine(req, res) {
  res.json(await orderService.listMyOrders(req.user.id, req.validatedQuery));
}

export async function exportMine(req, res) {
  res.json({ items: await orderService.exportMyOrders(req.user.id, req.validatedQuery) });
}

export async function archiveMine(req, res) {
  res.json({ order: await orderService.archiveMyOrder(req.user.id, req.params.id) });
}

export async function archiveMineClosed(req, res) {
  res.json(await orderService.archiveMyClosedOrders(req.user.id));
}

export async function getMine(req, res) {
  res.json({ order: await orderService.getMyOrder(req.user.id, req.params.id) });
}
