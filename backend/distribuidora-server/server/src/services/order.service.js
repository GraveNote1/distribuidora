import { salePack, inventoryUnits, packSizeOf } from "../utils/packs.js";
import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { Order, ORDER_STATUSES } from "../models/Order.js";
import { Payment } from "../models/Payment.js";
import { Product } from "../models/Product.js";
import { StockMovement } from "../models/StockMovement.js";
import { Variant } from "../models/Variant.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { createCheckoutPreference, getCheckoutOrder, getPayment } from "./mercadopago.service.js";

const cents = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

function combineItems(items) {
  const quantities = new Map();
  for (const { variantId, quantity } of items) quantities.set(variantId, (quantities.get(variantId) || 0) + quantity);
  if ([...quantities.values()].some((quantity) => quantity > 200)) throw new AppError("Máximo 200 unidades por presentación", 400);
  return [...quantities].map(([variantId, quantity]) => ({ variantId, quantity }));
}

export async function createOrder(user, data) {
  const cart = combineItems(data.items);
  const paymentMethod = data.paymentMethod;
  const address = data.deliveryAddress;
  const reservedUntil = paymentMethod === "online"
    ? new Date(Date.now() + env.PAYMENT_RESERVATION_MINUTES * 60_000)
    : undefined;
  const session = await mongoose.startSession();
  let order;

  try {
    await session.withTransaction(async () => {
      const variantIds = cart.map((item) => item.variantId);
      const variants = await Variant.find({ _id: { $in: variantIds }, active: true })
        .select("+price +priceWholesale")
        .session(session);
      if (variants.length !== cart.length) throw new AppError("Uno o más productos ya no están disponibles", 409);

      const productIds = [...new Set(variants.map((variant) => String(variant.product)))];
      const products = await Product.find({ _id: { $in: productIds }, active: true })
        .populate({ path: "category", match: { active: true }, select: "_id" })
        .session(session);
      const productById = new Map(products.filter((item) => item.category).map((item) => [String(item._id), item]));
      const variantById = new Map(variants.map((item) => [String(item._id), item]));
      const orderItems = [];
      let total = 0;

      for (const line of cart) {
        const variant = variantById.get(line.variantId);
        const product = variant && productById.get(String(variant.product));
        if (!variant || !product) throw new AppError("Uno o más productos ya no están disponibles", 409);

        const unitPrice = user.customerType === "wholesale" && variant.priceWholesale != null
          ? variant.priceWholesale
          : variant.price;
        const pack = salePack(variant, line.quantity, unitPrice);
        if (!pack) throw new AppError(`Solo se vende ${product.name} en bultos de ${packSizeOf(variant)} unidades`, 400);
        const lineTotal = cents(pack.unitPrice * pack.quantity);
        total = cents(total + lineTotal);

        const inventoryUpdate = paymentMethod === "online"
          ? { $inc: { reservedStock: line.quantity } }
          : { $inc: { stock: -line.quantity } };
        const inventoryChange = await Variant.updateOne({
          _id: variant._id,
          active: true,
          $expr: { $gte: [{ $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }] }, line.quantity] },
        }, inventoryUpdate, { session });
        if (inventoryChange.modifiedCount !== 1) throw new AppError(`Stock insuficiente para ${product.name} · ${variant.label}`, 409);

        orderItems.push({
          variant: variant._id,
          sku: variant.sku,
          productName: product.name,
          ...pack,
          lineTotal,
        });
      }

      const initialStatus = paymentMethod === "online" ? ORDER_STATUSES.PENDING_PAYMENT : ORDER_STATUSES.PENDING_DELIVERY;
      const [created] = await Order.create([{
        customer: user._id,
        customerSnapshot: { name: user.name, email: user.email, phone: user.phone, businessName: user.businessName },
        items: orderItems,
        total,
        paymentMethod,
        paymentStatus: paymentMethod === "online" ? "pending" : "not_required",
        status: initialStatus,
        deliveryAddress: address,
        reservedUntil,
        statusHistory: [{ status: initialStatus, note: paymentMethod === "online" ? "Pedido creado y unidades reservadas" : "Pedido contra entrega confirmado y stock descontado", changedAt: new Date() }],
      }], { session });
      order = created;
      if (paymentMethod === "on_delivery") {
        await StockMovement.create(orderItems.map((item) => ({
          variant: item.variant,
          delta: -inventoryUnits(item),
          type: "sale",
          reason: `Pedido contra entrega ${created._id}`,
          order: created._id,
          createdBy: user._id,
        })), { session });
      }
    });
  } finally {
    await session.endSession();
  }

  if (paymentMethod === "on_delivery") return { order: publicOrder(order), checkoutUrl: null };

  try {
    const checkout = await createCheckoutPreference(order);
    await Payment.create({
      order: order._id,
      mpPreferenceId: checkout.preferenceId,
      status: "preference_created",
      amount: order.total,
      currency: "ARS",
      rawResponse: checkout.rawResponse,
    });
    return { order: publicOrder(order), checkoutUrl: checkout.checkoutUrl };
  } catch (error) {
    await releaseReservation(order._id, ORDER_STATUSES.CANCELLED, "No se pudo iniciar el pago; se liberó el stock");
    if (error instanceof AppError) throw error;
    console.error("Mercado Pago preference error:", error.message);
    throw new AppError("No se pudo iniciar el pago. Intenta nuevamente.", 502);
  }
}

function publicOrder(order) {
  return { id: String(order._id), items: order.items, total: order.total, status: order.status, paymentMethod: order.paymentMethod, createdAt: order.createdAt };
}

async function releaseReservation(orderId, nextStatus, note) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: orderId, status: ORDER_STATUSES.PENDING_PAYMENT }).session(session);
      if (!order) return;
      for (const item of order.items) {
        const released = await Variant.updateOne({ _id: item.variant, reservedStock: { $gte: inventoryUnits(item) } }, {
          $inc: { reservedStock: -inventoryUnits(item) },
        }, { session });
        if (released.modifiedCount !== 1) throw new AppError("No se pudo liberar una reserva de stock", 409);
      }
      order.status = nextStatus;
      order.paymentStatus = nextStatus === ORDER_STATUSES.EXPIRED ? "expired" : "rejected";
      order.statusHistory.push({ status: nextStatus, note, changedAt: new Date() });
      await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
}

export async function cancelPendingOrder(orderId, customerId = null) {
  const session = await mongoose.startSession();
  let cancelled = false;
  try {
    await session.withTransaction(async () => {
      const filter = { _id: orderId, archivedAt: null, status: ORDER_STATUSES.PENDING_PAYMENT };
      if (customerId) filter.customer = customerId;
      const order = await Order.findOne(filter).session(session);
      if (!order) return;
      for (const item of order.items) {
        const released = await Variant.updateOne({ _id: item.variant, reservedStock: { $gte: inventoryUnits(item) } }, {
          $inc: { reservedStock: -inventoryUnits(item) },
        }, { session });
        if (released.modifiedCount !== 1) throw new AppError("No se pudo liberar una reserva de stock", 409);
      }
      order.status = ORDER_STATUSES.CANCELLED;
      order.paymentStatus = "cancelled";
      order.archivedAt = new Date();
      order.statusHistory.push({ status: ORDER_STATUSES.CANCELLED, note: "Pedido cancelado desde el historial; se liberó el stock reservado", changedAt: new Date(), ...(customerId ? { changedBy: customerId } : {}) });
      await order.save({ session });
      cancelled = true;
    });
  } finally {
    await session.endSession();
  }
  return cancelled;
}

export async function expirePendingOrders(now = new Date()) {
  const expired = await Order.find({ status: ORDER_STATUSES.PENDING_PAYMENT, reservedUntil: { $lte: now } })
    .select("_id")
    .limit(100)
    .lean();
  for (const { _id } of expired) {
    await releaseReservation(_id, ORDER_STATUSES.EXPIRED, "Venció el plazo de pago; se liberó el stock");
  }
  return expired.length;
}

export async function processPaymentNotification(paymentId) {
  const payment = await getPayment(paymentId);
  return processVerifiedPayment(payment);
}

export async function processCheckoutOrderNotification(mpOrderId) {
  const mpOrder = await getCheckoutOrder(mpOrderId);
  if (!mpOrder.external_reference || !mongoose.isValidObjectId(mpOrder.external_reference)) {
    throw new AppError("La order de Mercado Pago no tiene una referencia local válida", 400);
  }
  if (mpOrder.status !== "processed" || mpOrder.status_detail !== "accredited") {
    return { outcome: "pending" };
  }

  const transaction = mpOrder.transactions?.payments?.find((item) => item.status === "processed" && item.status_detail === "accredited");
  if (!transaction?.id) throw new AppError("La order aprobada no contiene una transacción identificable", 502);
  return processVerifiedPayment({
    id: transaction.id,
    external_reference: mpOrder.external_reference,
    status: "approved",
    transaction_amount: Number(mpOrder.total_paid_amount ?? transaction.paid_amount ?? mpOrder.total_amount),
    currency_id: mpOrder.currency_id || mpOrder.currency || "ARS",
    rawResponse: mpOrder,
  });
}

async function processVerifiedPayment(payment) {
  if (!payment.external_reference || !mongoose.isValidObjectId(payment.external_reference)) {
    throw new AppError("El pago no tiene una referencia de pedido válida", 400);
  }

  const orderId = payment.external_reference;
  const session = await mongoose.startSession();
  let outcome = "updated";
  try {
    await session.withTransaction(async () => {
      const existingAttempt = await Payment.findOne({ mpPaymentId: String(payment.id) }).session(session);
      if (existingAttempt?.status === payment.status && payment.status === "approved") {
        outcome = "duplicate";
        return;
      }
      const order = await Order.findById(orderId).session(session);
      if (!order) throw new AppError("Pedido asociado al pago no encontrado", 404);
      const amountMatches = cents(Number(payment.transaction_amount)) === cents(order.total);
      const currencyMatches = payment.currency_id === "ARS";
      const status = amountMatches && currencyMatches ? payment.status : "amount_mismatch";

      if (existingAttempt) {
        existingAttempt.status = status;
        existingAttempt.rawResponse = payment.rawResponse || payment;
        await existingAttempt.save({ session });
      } else {
        await Payment.create([{
          order: order._id,
          mpPreferenceId: payment.preference_id ? String(payment.preference_id) : undefined,
          mpPaymentId: String(payment.id),
          status,
          amount: Number(payment.transaction_amount) || 0,
          currency: payment.currency_id || "ARS",
          rawResponse: payment.rawResponse || payment,
        }], { session });
      }

      if (!amountMatches || !currencyMatches) {
        if (payment.status === "approved") {
          order.paymentStatus = "amount_mismatch";
          order.status = ORDER_STATUSES.PAYMENT_REVIEW;
          order.archivedAt = null;
          order.statusHistory.push({ status: ORDER_STATUSES.PAYMENT_REVIEW, note: "El monto o la moneda del pago no coincide; revisar manualmente", changedAt: new Date() });
          await order.save({ session });
          outcome = "review";
        }
        return;
      }

      if (payment.status === "approved") {
        if (order.status === ORDER_STATUSES.PENDING_PAYMENT) {
          let canSettle = true;
          for (const item of order.items) {
            const variant = await Variant.findOne({ _id: item.variant, stock: { $gte: inventoryUnits(item) }, reservedStock: { $gte: inventoryUnits(item) } }).session(session);
            if (!variant) { canSettle = false; break; }
          }
          if (canSettle) {
            for (const item of order.items) {
              const settled = await Variant.updateOne({ _id: item.variant, stock: { $gte: inventoryUnits(item) }, reservedStock: { $gte: inventoryUnits(item) } }, {
                $inc: { stock: -inventoryUnits(item), reservedStock: -inventoryUnits(item) },
              }, { session });
              if (settled.modifiedCount !== 1) throw new AppError("No se pudo confirmar el stock reservado", 409);
              await StockMovement.create([{
                variant: item.variant, delta: -inventoryUnits(item), type: "sale",
                reason: `Pedido ${order._id} pagado`, order: order._id, createdBy: order.customer,
              }], { session });
            }
            order.status = ORDER_STATUSES.PAID;
            order.paymentStatus = "approved";
            order.statusHistory.push({ status: ORDER_STATUSES.PAID, note: "Pago aprobado y stock confirmado por Mercado Pago", changedAt: new Date() });
          } else {
            order.status = ORDER_STATUSES.PAYMENT_REVIEW;
            order.archivedAt = null;
            order.paymentStatus = "approved_after_expiry";
            order.statusHistory.push({ status: ORDER_STATUSES.PAYMENT_REVIEW, note: "Pago aprobado sin una reserva de stock completa; requiere revisión", changedAt: new Date() });
            outcome = "review";
          }
        } else {
          order.status = ORDER_STATUSES.PAYMENT_REVIEW;
          order.archivedAt = null;
          order.paymentStatus = order.paymentStatus === "approved" ? "duplicate_approved" : "approved_after_expiry";
          order.statusHistory.push({ status: ORDER_STATUSES.PAYMENT_REVIEW, note: "Pago aprobado para un pedido ya procesado o vencido; requiere revisión", changedAt: new Date() });
          outcome = "review";
        }
      }
      await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return { outcome };
}

export async function listMyOrders(userId, { page, limit }) {
  const filter = { customer: userId, archivedAt: null };
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("status paymentMethod paymentStatus total createdAt items").lean(),
    Order.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

const ARCHIVABLE_ORDER_STATUSES = [ORDER_STATUSES.DELIVERED, ORDER_STATUSES.CANCELLED, ORDER_STATUSES.EXPIRED];

function orderDateRange({ period, year, month }) {
  const start = period === "month"
    ? new Date(`${year}-${String(month).padStart(2, "0")}-01T00:00:00-03:00`)
    : new Date(`${year}-01-01T00:00:00-03:00`);
  const end = period === "month"
    ? new Date(`${month === 12 ? year + 1 : year}-${String(month === 12 ? 1 : month + 1).padStart(2, "0")}-01T00:00:00-03:00`)
    : new Date(`${year + 1}-01-01T00:00:00-03:00`);
  return { $gte: start, $lt: end };
}

export async function exportMyOrders(userId, query) {
  return Order.find({ customer: userId, archivedAt: null, createdAt: orderDateRange(query) })
    .sort({ createdAt: 1 })
    .select("customerSnapshot items total paymentMethod paymentStatus status deliveryAddress createdAt")
    .lean();
}

export async function archiveMyOrder(userId, orderId) {
  if (!mongoose.isValidObjectId(orderId)) throw new AppError("ID de pedido inválido", 400);
  const order = await Order.findOneAndUpdate(
    { _id: orderId, customer: userId, archivedAt: null, status: { $in: ARCHIVABLE_ORDER_STATUSES } },
    { $set: { archivedAt: new Date() } },
    { new: true },
  ).select("_id status").lean();
  if (order) return order;
  if (await cancelPendingOrder(orderId, userId)) return { _id: orderId, status: ORDER_STATUSES.CANCELLED };
  throw new AppError("No se puede borrar este pedido: solo los pedidos cerrados o en espera de pago pueden quitarse del historial", 409);
}

export async function archiveMyClosedOrders(userId) {
  const pending = await Order.find({ customer: userId, archivedAt: null, status: ORDER_STATUSES.PENDING_PAYMENT }).select("_id").lean();
  let cancelledCount = 0;
  for (const order of pending) if (await cancelPendingOrder(order._id, userId)) cancelledCount += 1;
  const result = await Order.updateMany(
    { customer: userId, archivedAt: null, status: { $in: ARCHIVABLE_ORDER_STATUSES } },
    { $set: { archivedAt: new Date() } },
  );
  return { archivedCount: result.modifiedCount + cancelledCount };
}

export async function getMyOrder(userId, orderId) {
  if (!mongoose.isValidObjectId(orderId)) throw new AppError("ID de pedido inválido", 400);
  const order = await Order.findOne({ _id: orderId, customer: userId, archivedAt: null }).lean();
  if (!order) throw new AppError("Pedido no encontrado", 404);
  const payment = await Payment.findOne({ order: order._id, mpPaymentId: { $exists: true, $ne: null } })
    .sort({ createdAt: -1 })
    .select("mpPaymentId status amount currency +rawResponse")
    .lean();
  const raw = payment?.rawResponse || {};
  const mpOrderPayment = raw.transactions?.payments?.find((item) => String(item.id) === String(payment?.mpPaymentId));
  const candidateUrl = raw.transaction_details?.external_resource_url
    || raw.point_of_interaction?.transaction_data?.ticket_url
    || mpOrderPayment?.payment_method?.ticket_url;
  let receiptUrl = null;
  try {
    const url = new URL(candidateUrl);
    if (url.protocol === "https:" && (url.hostname === "mercadopago.com" || url.hostname.endsWith(".mercadopago.com") || url.hostname === "mercadopago.com.ar" || url.hostname.endsWith(".mercadopago.com.ar"))) {
      receiptUrl = url.toString();
    }
  } catch { /* Mercado Pago may not provide an external ticket for this payment method. */ }
  const transaction = mpOrderPayment || raw;
  const safePaymentDetails = payment ? {
    id: payment.mpPaymentId,
    status: payment.status,
    receiptUrl,
    method: [transaction.payment_type_id, transaction.payment_method_id].filter(Boolean).join(" · ") || null,
    approvedAt: transaction.date_approved || transaction.date_last_updated || null,
    amount: Number(transaction.transaction_amount ?? payment.amount) || 0,
    installments: Number(transaction.installments) || null,
    payerEmail: typeof transaction.payer?.email === "string" ? transaction.payer.email : null,
    cardLastFour: /^\d{4}$/.test(String(transaction.card?.last_four_digits || "")) ? String(transaction.card.last_four_digits) : null,
  } : null;
  return {
    ...order,
    paymentReceipt: safePaymentDetails,
  };
}
