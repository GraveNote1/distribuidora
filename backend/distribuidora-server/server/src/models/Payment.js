import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  mpPreferenceId: { type: String, trim: true, index: true },
  mpPaymentId: { type: String, trim: true, unique: true, sparse: true },
  status: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "ARS", trim: true },
  rawResponse: { type: mongoose.Schema.Types.Mixed, select: false },
}, { timestamps: true });

paymentSchema.index({ order: 1, createdAt: -1 });
export const Payment = mongoose.model("Payment", paymentSchema);
