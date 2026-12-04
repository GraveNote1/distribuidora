import mongoose from "mongoose";
import { Order, ACTIVE_ORDER_STATUSES, ORDER_STATUSES } from "../models/Order.js";
import { AppError } from "../utils/AppError.js";
import { cancelPendingOrder } from "./order.service.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listActiveOrders({ search, status, page, limit }) {
  const filter = { archivedAt: null, status: status ? status : { $in: ACTIVE_ORDER_STATUSES } };
  if (search) {
    const expression = new RegExp(escapeRegex(search), "i");
    const searchOptions = [
      { "customerSnapshot.name": expression },
      { "customerSnapshot.email": expression },
      { "customerSnapshot.businessName": expression },
    ];
    if (mongoose.isValidObjectId(search)) searchOptions.push({ _id: new mongoose.Types.ObjectId(search) });
    filter.$or = searchOptions;
  }

  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate("customer", "name email phone businessName")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

function orderDateRange({ period, year, month }) {
  const start = period === "month"
    ? new Date(`${year}-${String(month).padStart(2, "0")}-01T00:00:00-03:00`)
    : new Date(`${year}-01-01T00:00:00-03:00`);
  const end = period === "month"
    ? new Date(`${month === 12 ? year + 1 : year}-${String(month === 12 ? 1 : month + 1).padStart(2, "0")}-01T00:00:00-03:00`)
    : new Date(`${year + 1}-01-01T00:00:00-03:00`);
  return { $gte: start, $lt: end };
}

export async function exportOrders(query) {
  return Order.find({ archivedAt: null, createdAt: orderDateRange(query) })
    .populate("customer", "name email phone businessName")
    .sort({ createdAt: 1 })
    .lean();
}

export async function getActiveOrder(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("ID de pedido inválido", 400);
  const order = await Order.findOne({ _id: id, archivedAt: null, status: { $in: [...ACTIVE_ORDER_STATUSES, ORDER_STATUSES.DELIVERED, ORDER_STATUSES.CANCELLED, ORDER_STATUSES.EXPIRED] } })
    .populate("customer", "name email phone businessName")
    .populate("statusHistory.changedBy", "name")
    .lean();
  if (!order) throw new AppError("Pedido activo no encontrado", 404);
  return order;
}

const ARCHIVABLE_STATUSES = [ORDER_STATUSES.DELIVERED, ORDER_STATUSES.CANCELLED, ORDER_STATUSES.EXPIRED];

export async function archiveOrder(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("ID de pedido inválido", 400);
  const order = await Order.findOneAndUpdate(
    { _id: id, archivedAt: null, status: { $in: ARCHIVABLE_STATUSES } },
    { $set: { archivedAt: new Date() } },
    { new: true },
  ).select("_id status").lean();
  if (order) return order;
  if (await cancelPendingOrder(id)) return { _id: id, status: ORDER_STATUSES.CANCELLED };
  throw new AppError("Solo se pueden limpiar pedidos cerrados o en espera de pago", 409);
}

export async function archiveClosedOrders() {
  const pending = await Order.find({ archivedAt: null, status: ORDER_STATUSES.PENDING_PAYMENT }).select("_id").lean();
  let cancelledCount = 0;
  for (const order of pending) if (await cancelPendingOrder(order._id)) cancelledCount += 1;
  const result = await Order.updateMany(
    { archivedAt: null, status: { $in: ARCHIVABLE_STATUSES } },
    { $set: { archivedAt: new Date() } },
  );
  return { archivedCount: result.modifiedCount + cancelledCount };
}
