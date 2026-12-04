import * as customerService from "../services/customer.service.js";

export async function list(req, res) {
  res.json(await customerService.listCustomers(req.validatedQuery));
}

export async function getOne(req, res) {
  res.json({ customer: await customerService.getCustomer(req.params.id) });
}

export async function update(req, res) {
  const customer = await customerService.updateCustomer(req.params.id, req.body);
  res.json({ customer });
}
