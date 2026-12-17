import { packSizeOf, packTypeOf } from "../utils/packs.js";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { Variant } from "../models/Variant.js";

export async function listCategories() {
  return Category.find({ active: true }).sort({ name: 1 }).select("name slug").lean();
}

export async function listProducts({ category, search, page = 1, limit = 50, user }) {
  const categoryFilter = category
    ? await Category.findOne({ slug: category, active: true }).select("_id").lean()
    : null;
  if (category && !categoryFilter) return { items: [], total: 0, page, limit, pages: 1 };
  const activeCategoryIds = categoryFilter
    ? [categoryFilter._id]
    : (await Category.find({ active: true }).distinct("_id"));
  if (!activeCategoryIds.length) return { items: [], total: 0, page, limit, pages: 1 };

  const filter = { active: true, category: { $in: activeCategoryIds } };
  if (search) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 80);
    filter.$or = [
      { name: { $regex: safeSearch, $options: "i" } },
      { brand: { $regex: safeSearch, $options: "i" } },
      { description: { $regex: safeSearch, $options: "i" } },
    ];
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate({ path: "category", match: { active: true }, select: "name slug" })
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  const visibleProducts = products.filter((product) => product.category);
  const variants = await Variant.find({
    product: { $in: visibleProducts.map((product) => product._id) },
    active: true,
  })
    .select("sku label packSize packType stock reservedStock product" + (user ? " +price +priceWholesale" : ""))
    .sort({ label: 1 })
    .lean();
  const variantsByProduct = new Map();
  for (const variant of variants) {
    const key = String(variant.product);
    const list = variantsByProduct.get(key) ?? [];
    const available = Math.max(0, variant.stock - (variant.reservedStock ?? 0));
    const item = {
      id: String(variant._id),
      sku: variant.sku,
      label: variant.label,
      available,
      packSize: packSizeOf(variant),
      packType: packTypeOf(variant),
      ...(user ? {
        price: user.customerType === "wholesale" && variant.priceWholesale != null
          ? variant.priceWholesale
          : variant.price,
      } : {}),
    };
    list.push(item);
    variantsByProduct.set(key, list);
  }

  const items = visibleProducts
    .map((product) => ({
      id: String(product._id),
      name: product.name,
      brand: product.brand ?? "",
      description: product.description ?? "",
      image: product.image ?? "",
      category: product.category.name,
      categorySlug: product.category.slug,
      variants: variantsByProduct.get(String(product._id)) ?? [],
    }))
    .filter((product) => product.variants.length > 0);
  return { items, total, page, limit, pages: Math.ceil(total / limit) || 1 };
}
