import * as service from "../services/admin.catalog.service.js";

export async function listCategories(_req, res) {
  res.json({ categories: await service.listCategories() });
}

export async function getCategory(req, res) {
  res.json({ category: await service.getCategory(req.params.id) });
}

export async function createCategory(req, res) {
  res.status(201).json({ category: await service.createCategory(req.body) });
}

export async function updateCategory(req, res) {
  res.json({ category: await service.updateCategory(req.params.id, req.body) });
}

export async function deleteCategory(req, res) {
  res.json({ category: await service.deleteCategory(req.params.id) });
}

export async function listProducts(req, res) {
  res.json(await service.listProducts(req.validatedQuery));
}

export async function getProduct(req, res) {
  res.json({ product: await service.getProduct(req.params.id) });
}

export async function createProduct(req, res) {
  res.status(201).json({ product: await service.createProduct(req.body) });
}

export async function updateProduct(req, res) {
  res.json({ product: await service.updateProduct(req.params.id, req.body) });
}

export async function deleteProduct(req, res) {
  res.json({ product: await service.deleteProduct(req.params.id) });
}

export async function listVariants(req, res) {
  res.json({ variants: await service.listVariants(req.params.productId) });
}

export async function getVariant(req, res) {
  res.json({ variant: await service.getVariant(req.params.productId, req.params.variantId) });
}

export async function createVariant(req, res) {
  res.status(201).json({ variant: await service.createVariant(req.params.productId, req.body) });
}

export async function updateVariant(req, res) {
  res.json({ variant: await service.updateVariant(req.params.productId, req.params.variantId, req.body) });
}

export async function deleteVariant(req, res) {
  res.json({ variant: await service.deleteVariant(req.params.productId, req.params.variantId) });
}

export async function adjustStock(req, res) {
  res.json({ variant: await service.adjustStock(req.params.variantId, req.body, req.user.id) });
}

export async function stockMovements(req, res) {
  res.json(await service.listStockMovements(req.params.variantId, req.validatedQuery));
}
