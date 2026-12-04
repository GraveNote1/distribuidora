import mongoose from "mongoose";
import { slugify } from "../utils/slugify.js";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, index: true },
    brand: { type: String, trim: true, index: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    description: { type: String, trim: true },
    image: { type: String },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.pre("validate", function (next) {
  if (this.isModified("name") || this.isModified("brand")) {
    this.slug = slugify(`${this.brand ?? ""} ${this.name}`);
  }
  next();
});

productSchema.index({ name: "text", brand: "text" });
productSchema.index({ active: 1, category: 1, name: 1 });

export const Product = mongoose.model("Product", productSchema);
