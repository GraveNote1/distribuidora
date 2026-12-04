import mongoose from "mongoose";
import { slugify } from "../utils/slugify.js";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, unique: true, index: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ active: 1, name: 1 });

categorySchema.pre("validate", function (next) {
  if (this.isModified("name")) this.slug = slugify(this.name);
  next();
});

export const Category = mongoose.model("Category", categorySchema);
