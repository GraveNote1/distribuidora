import mongoose from "mongoose";

/**
 * Presentación vendible de un producto (caja x12, barril 50L, etc.).
 * Va en su propia colección porque el stock se actualiza de forma atómica
 * y muy seguido.
 *
 * Los precios tienen select:false: NO salen en ninguna consulta a menos
 * que el servicio los pida explícitamente (.select("+price +priceWholesale"))
 * y solo se hace para usuarios autenticados.
 */
const variantSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    label: { type: String, required: true, trim: true }, // "Botella 500ml"
    packSize: { type: Number, min: 2, max: 200, validate: Number.isInteger },
    packType: { type: String, enum: ["Caja", "Pack"] },
    price: { type: Number, required: true, min: 0, select: false },
    priceWholesale: { type: Number, min: 0, select: false },
    stock: { type: Number, required: true, min: 0, default: 0 },
    reservedStock: { type: Number, min: 0, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

variantSchema.index({ product: 1, active: 1, label: 1 });

export const Variant = mongoose.model("Variant", variantSchema);
