import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { Variant } from "../models/Variant.js";
import { slugify } from "../utils/slugify.js";

const apply = process.argv.includes("--apply");
const categoryAliases = new Map([
  ["aguas", "agua"],
  ["aperitivos", "alcohol"],
]);

function categorySlug(value) {
  const slug = slugify(value ?? "");
  return categoryAliases.get(slug) ?? slug;
}

function validNumber(value, label, { integer = false } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || (integer && !Number.isInteger(number))) {
    throw new Error(`${label} inválido en el CSV importado`);
  }
  return number;
}

try {
  await connectDB();

  const legacyProducts = await Product.collection.find({
    category: { $type: "string" },
    sku: { $type: "string" },
    label: { $type: "string" },
    price: { $exists: true },
  }).toArray();

  const categories = await Category.find({ active: true }).select("name slug").lean();
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  const plans = legacyProducts.map((product) => {
    const category = categoryBySlug.get(categorySlug(product.category));
    if (!category) throw new Error(`No existe una categoría activa para "${product.category}"`);
    if (!product.name || !product.sku.trim() || !product.label.trim()) {
      throw new Error(`Producto incompleto: ${product.name ?? product._id}`);
    }
    const price = validNumber(product.price, `Precio de ${product.name}`);
    const stock = product.stock == null ? 0 : validNumber(product.stock, `Stock de ${product.name}`, { integer: true });
    const priceWholesale = product.priceWholesale == null || product.priceWholesale === ""
      ? undefined
      : validNumber(product.priceWholesale, `Precio mayorista de ${product.name}`);
    const sku = product.sku.trim().toUpperCase();
    return {
      product,
      category,
      sku,
      price,
      stock,
      priceWholesale,
      productSlug: slugify(`${product.brand ?? ""} ${product.name}`),
    };
  });

  const slugs = new Set();
  for (const plan of plans) {
    if (slugs.has(plan.productSlug)) throw new Error(`Slug de producto duplicado: ${plan.productSlug}`);
    slugs.add(plan.productSlug);
    const existingProduct = await Product.collection.findOne({
      slug: plan.productSlug,
      _id: { $ne: plan.product._id },
    });
    if (existingProduct) throw new Error(`Slug ya utilizado: ${plan.productSlug}`);

    const existingVariant = await Variant.findOne({ sku: plan.sku }).select("product").lean();
    if (existingVariant && String(existingVariant.product) !== String(plan.product._id)) {
      throw new Error(`SKU ${plan.sku} ya pertenece a otro producto`);
    }
  }

  console.log(`${apply ? "Aplicando" : "Vista previa"}: ${plans.length} productos detectados en ${mongoose.connection.name}.`);
  console.log(`Categorías activas: ${categories.map((category) => category.name).join(", ")}`);
  console.table(plans.map(({ product, category, sku, price, stock }) => ({
    producto: product.name,
    categoría: category.name,
    sku,
    precio: price,
    stock,
  })));

  if (!apply) {
    console.log("No se modificó la base. Pasá --apply para guardar los cambios.");
  } else {
    for (const plan of plans) {
      const variantUpdate = {
        product: plan.product._id,
        sku: plan.sku,
        label: plan.product.label.trim(),
        price: plan.price,
        stock: plan.stock,
        reservedStock: 0,
        active: plan.product.active !== false && plan.product.active !== "false",
      };
      if (plan.priceWholesale !== undefined) variantUpdate.priceWholesale = plan.priceWholesale;

      const variantUpdateDocument = { $set: variantUpdate };
      if (plan.priceWholesale === undefined) variantUpdateDocument.$unset = { priceWholesale: "" };
      await Variant.findOneAndUpdate(
        { sku: plan.sku },
        variantUpdateDocument,
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
      );
      await Product.collection.updateOne(
        { _id: plan.product._id },
        {
          $set: { category: plan.category._id, slug: plan.productSlug },
          $unset: { sku: "", label: "", price: "", priceWholesale: "", stock: "", reservedStock: "" },
        }
      );
    }
    console.log(`Listo: ${plans.length} productos normalizados con sus variantes.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
