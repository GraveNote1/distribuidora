import * as orderService from "../services/admin.order.service.js";

export async function list(req, res) {
  res.json(await orderService.listActiveOrders(req.validatedQuery));
}

export async function exportOrders(req, res) {
  res.json({ items: await orderService.exportOrders(req.validatedQuery) });
}

export async function getOne(req, res) {
  res.json({ order: await orderService.getActiveOrder(req.params.id) });
}

export async function archive(req, res) {
  res.json({ order: await orderService.archiveOrder(req.params.id) });
}

export async function archiveClosed(req, res) {
  res.json(await orderService.archiveClosedOrders());
}
