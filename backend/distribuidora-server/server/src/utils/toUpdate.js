/**
 * Convierte { name, address: { city } } en { name, "address.city" }
 * para que actualizar la dirección parcialmente no borre los demás campos.
 */
export function toUpdate(data) {
  const { address, ...rest } = data;
  const set = { ...rest };
  if (address) {
    for (const [key, value] of Object.entries(address)) {
      set[`address.${key}`] = value;
    }
  }
  return set;
}
