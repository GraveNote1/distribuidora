import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { Variant } from "../models/Variant.js";
import { StockMovement } from "../models/StockMovement.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

function missing(resource) { throw new AppError(`${resource} no encontrado`, 404); }

export async function listCategories() {
  return Category.find().sort({ name: 1 }).lean();
}
export async function getCategory(id) {
  const item = await Category.findById(id).lean();
  if (!item) missing("Categoría");
  return item;
}
export async function createCategory(data) {
  return Category.create(data);
}
export async function updateCategory(id, data) {
  if (data.name) data.slug = slugify(data.name);
  if (data.active === false && await Product.exists({ category: id, active: true })) {
    throw new AppError("La categoría tiene productos activos; desactívalos o reasígnalos primero", 409);
  }
  const item = await Category.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
  if (!item) missing("Categoría");
  return item;
}
export async function deleteCategory(id) {
  const item = await Category.findById(id);
  if (!item) missing("Categoría");
  const linkedProducts = await Product.exists({ category: id, active: true });
  if (linkedProducts) throw new AppError("La categoría tiene productos activos; desactívalos o reasígnalos primero", 409);
  item.active = false;
  await item.save();
  return item;
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export async function listProducts({ search, category, active, page, limit }) {
  const filter = {};
  if (active !== undefined) filter.active = active;
  if (category) filter.category = category;
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { brand: rx }, { description: rx }, { slug: rx }];
  }
  const [items, total] = await Promise.all([
    Product.find(filter).populate("category", "name slug active").sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  const ids = items.map((item) => item._id);
  const variants = await Variant.find({ product: { $in: ids } }).select("+price +priceWholesale").sort({ label: 1 }).lean();
  const byProduct = new Map();
  for (const variant of variants) {
    const key = String(variant.product);
    byProduct.set(key, [...(byProduct.get(key) ?? []), variant]);
  }
  return {
    items: items.map((item) => ({ ...item, variants: byProduct.get(String(item._id)) ?? [] })),
    total, page, pages: Math.ceil(total / limit) || 1,
  };
}
export async function getProduct(id) {
  const product = await Product.findById(id).populate("category", "name slug active").lean();
  if (!product) missing("Producto");
  product.variants = await Variant.find({ product: id }).select("+price +priceWholesale").sort({ label: 1 }).lean();
  return product;
}
async function ensureCategory(categoryId) {
  const category = await Category.findOne({ _id: categoryId, active: true }).select("_id").lean();
  if (!category) throw new AppError("La categoría no existe o está inactiva", 400);
}
export async function createProduct(data) {
  await ensureCategory(data.category);
  return Product.create(data);
}
export async function updateProduct(id, data) {
  if (data.category) await ensureCategory(data.category);
  if (data.active === false && await Variant.exists({ product: id, reservedStock: { $gt: 0 } })) {
    throw new AppError("No se puede desactivar un producto con unidades reservadas", 409);
  }
  if (data.name || Object.hasOwn(data, "brand")) {
    const current = await Product.findById(id).select("name brand").lean();
    if (!current) missing("Producto");
    const name = data.name ?? current.name;
    const brand = Object.hasOwn(data, "brand") ? data.brand : current.brand;
    data.slug = slugify(`${brand ?? ""} ${name}`);
  }
  const product = await Product.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).populate("category", "name slug active");
  if (!product) missing("Producto");
  return product;
}
export async function deleteProduct(id) {
  const session = await mongoose.startSession();
  let product;
  try {
    await session.withTransaction(async () => {
      product = await Product.findById(id).session(session);
      if (!product) missing("Producto");
      const hasReservations = await Variant.exists({ product: id, reservedStock: { $gt: 0 } }).session(session);
      if (hasReservations) throw new AppError("No se puede desactivar un producto con unidades reservadas", 409);
      product.active = false;
      await product.save({ session });
      await Variant.updateMany({ product: id }, { $set: { active: false } }, { session });
    });
  } finally {
    await session.endSession();
  }
  return product;
}

async function ensureProduct(productId) {
  const product = await Product.findOne({ _id: productId, active: true }).select("_id").lean();
  if (!product) throw new AppError("El producto no existe o está inactivo", 400);
}
export async function listVariants(productId) {
  await ensureProduct(productId);
  return Variant.find({ product: productId }).select("+price +priceWholesale").sort({ label: 1 }).lean();
}
export async function getVariant(productId, variantId) {
  const variant = await Variant.findOne({ _id: variantId, product: productId }).select("+price +priceWholesale").lean();
  if (!variant) missing("Presentación");
  return variant;
}
export async function createVariant(productId, data) {
  await ensureProduct(productId);
  return Variant.create({ ...data, product: productId });
}
export async function updateVariant(productId, variantId, data) {
  if (data.active === false) {
    const reserved = await Variant.exists({ _id: variantId, product: productId, reservedStock: { $gt: 0 } });
    if (reserved) throw new AppError("No se puede desactivar una presentación con unidades reservadas", 409);
  }
  const variant = await Variant.findOneAndUpdate({ _id: variantId, product: productId }, { $set: data }, { new: true, runValidators: true }).select("+price +priceWholesale");
  if (!variant) missing("Presentación");
  return variant;
}
export async function deleteVariant(productId, variantId) {
  const reserved = await Variant.exists({ _id: variantId, product: productId, reservedStock: { $gt: 0 } });
  if (reserved) throw new AppError("No se puede desactivar una presentación con unidades reservadas", 409);
  const variant = await Variant.findOneAndUpdate({ _id: variantId, product: productId }, { $set: { active: false } }, { new: true, runValidators: true }).select("+price +priceWholesale");
  if (!variant) missing("Presentación");
  return variant;
}

export async function adjustStock(variantId, { delta, reason }, adminId) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const filter = { _id: variantId, active: true };
      if (delta < 0) filter.$expr = { $gte: [{ $subtract: ["$stock", Math.abs(delta)] }, { $ifNull: ["$reservedStock", 0] }] };
      updated = await Variant.findOneAndUpdate(filter, { $inc: { stock: delta } }, { new: true, session }).select("sku label stock reservedStock");
      if (!updated) {
        const exists = await Variant.exists({ _id: variantId }).session(session);
        if (!exists) missing("Presentación");
        throw new AppError("El ajuste dejaría el stock por debajo de las unidades reservadas", 409);
      }
      await StockMovement.create([{ variant: variantId, delta, reason, createdBy: adminId }], { session });
    });
  } finally {
    await session.endSession();
  }
  return updated;
}
export async function listStockMovements(variantId, { page, limit }) {
  const exists = await Variant.exists({ _id: variantId });
  if (!exists) missing("Presentación");
  const filter = { variant: variantId };
  const [items, total] = await Promise.all([
    StockMovement.find(filter).populate("createdBy", "name email").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    StockMovement.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}
