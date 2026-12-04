import { User, ROLES } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { toUpdate } from "../utils/toUpdate.js";

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name: { name: 1 },
  lastLogin: { lastLoginAt: -1 },
};

// Campos que se muestran en la tabla del listado (más liviano que el perfil)
const LIST_FIELDS =
  "name email phone businessName customerType isActive createdAt lastLoginAt address.city address.zone";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Los admin nunca aparecen ni se tocan desde este módulo: siempre role=customer. */
export async function listCustomers(query) {
  const { search, customerType, isActive, sort, page, limit } = query;

  const filter = { role: ROLES.CUSTOMER };
  if (customerType) filter.customerType = customerType;
  if (isActive !== undefined) filter.isActive = isActive;
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { email: rx }, { businessName: rx }, { phone: rx }];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .select(LIST_FIELDS)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

export async function getCustomer(id) {
  const customer = await User.findOne({ _id: id, role: ROLES.CUSTOMER }).select("+adminNotes");
  if (!customer) throw new AppError("Cliente no encontrado", 404);

  // TODO (cuando existan los pedidos): agregar aquí el resumen del cliente
  // { totalOrders, totalSpent, lastOrderAt } y sus últimos pedidos.
  return customer;
}

export async function updateCustomer(id, data) {
  const customer = await User.findOneAndUpdate(
    { _id: id, role: ROLES.CUSTOMER },
    { $set: toUpdate(data) },
    { new: true, runValidators: true }
  ).select("+adminNotes");
  if (!customer) throw new AppError("Cliente no encontrado", 404);
  return customer;
}
