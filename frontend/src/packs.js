// Compatibilidad con la API anterior al despliegue de los tamaños de bulto.
// Las variantes importadas originalmente no tienen packSize.
export function packSizeOf(variant) {
  if (variant.packSize != null) return variant.packSize
  return /^(QUI|BRA|HEI|COR|AND|BUD|CIT)-/.test(variant.sku) ? 12 : 6
}

export function packTypeOf(variant) {
  return variant.packType || (/^(CCO|CCZ|SPR|FAN|PEP|ECO)-/.test(variant.sku) ? 'Pack' : 'Caja')
}

export function bulkOffer(variant) {
  const packSize = packSizeOf(variant)
  const packType = packTypeOf(variant)
  const available = Math.floor(variant.available / packSize)
  return {
    packSize, packType, available,
    limit: Math.min(available, Math.floor(200 / packSize)),
    detail: packType + ' x ' + packSize + ' · ' + variant.label,
    price: variant.price == null ? undefined : Math.round(variant.price * 100 * packSize) / 100,
  }
}

export function orderLine(item) {
  return { variantId: item.id, quantity: item.quantity * item.packSize }
}
