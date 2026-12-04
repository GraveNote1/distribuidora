import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema({
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "Variant", required: true, index: true },
  delta: { type: Number, required: true, validate: (value) => value !== 0 },
  type: { type: String, enum: ["adjustment", "reservation", "release", "sale"], default: "adjustment", index: true },
  reason: { type: String, required: true, trim: true, maxlength: 300 },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

stockMovementSchema.index({ variant: 1, createdAt: -1 });
export const StockMovement = mongoose.model("StockMovement", stockMovementSchema);
