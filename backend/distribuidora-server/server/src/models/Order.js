import mongoose from "mongoose";

export const ORDER_STATUSES = {
  PENDING_PAYMENT: "pending_payment",
  PENDING_DELIVERY: "pending_delivery",
  PAID: "paid",
  PREPARING: "preparing",
  ON_THE_WAY: "on_the_way",
  PAYMENT_REVIEW: "payment_review",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  EXPIRED: "expired",
};

export const ACTIVE_ORDER_STATUSES = [
  ORDER_STATUSES.PENDING_PAYMENT,
  ORDER_STATUSES.PENDING_DELIVERY,
  ORDER_STATUSES.PAID,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.ON_THE_WAY,
  ORDER_STATUSES.PAYMENT_REVIEW,
];

const orderItemSchema = new mongoose.Schema({
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "Variant", required: true },
  sku: { type: String, required: true, trim: true },
  productName: { type: String, required: true, trim: true },
  variantLabel: { type: String, required: true, trim: true },
  unitPrice: { type: Number, required: true, min: 0 },
  inventoryQuantity: { type: Number, min: 1, validate: Number.isInteger },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  lineTotal: { type: Number, required: true, min: 0 },
}, { _id: false });

const customerSnapshotSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  businessName: { type: String, trim: true },
}, { _id: false });

const addressSnapshotSchema = new mongoose.Schema({
  street: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  zone: { type: String, trim: true },
  notes: { type: String, trim: true },
}, { _id: false });

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, enum: Object.values(ORDER_STATUSES), required: true },
  note: { type: String, trim: true, maxlength: 300 },
  changedAt: { type: Date, default: Date.now },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  customerSnapshot: { type: customerSnapshotSchema, required: true },
  items: { type: [orderItemSchema], required: true, validate: (items) => items.length > 0 },
  total: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, enum: ["online", "on_delivery"], required: true },
  paymentStatus: { type: String, enum: ["not_required", "pending", "approved", "rejected", "cancelled", "refunded", "expired", "approved_after_expiry", "duplicate_approved", "amount_mismatch"], default: "pending" },
  status: { type: String, enum: Object.values(ORDER_STATUSES), required: true, index: true },
  deliveryAddress: { type: addressSnapshotSchema, required: true },
  reservedUntil: { type: Date },
  archivedAt: { type: Date, default: null, index: true },
  statusHistory: { type: [statusHistorySchema], default: [] },
}, { timestamps: true });

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });

export const Order = mongoose.model("Order", orderSchema);
