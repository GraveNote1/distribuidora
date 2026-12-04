import * as catalogService from "../services/catalog.service.js";

export async function categories(_req, res) {
  res.json({ categories: await catalogService.listCategories() });
}

export async function products(req, res) {
  const result = await catalogService.listProducts({
      ...req.validatedQuery,
      user: req.user,
  });
  res.json({ products: result.items, pagination: { total: result.total, page: result.page, limit: result.limit, pages: result.pages }, pricesVisible: Boolean(req.user) });
}
