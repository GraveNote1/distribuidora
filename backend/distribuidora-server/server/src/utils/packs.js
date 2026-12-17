// Las variantes importadas originalmente no tienen packSize.
export function packSizeOf(variant) {
  if (variant.packSize != null) return variant.packSize
  return /^(QUI|BRA|HEI|COR|AND|BUD|CIT)-/.test(variant.sku) ? 12 : 6
}

export function packTypeOf(variant) {
  return variant.packType || (/^(CCO|CCZ|SPR|FAN|PEP|ECO)-/.test(variant.sku) ? 'Pack' : 'Caja')
}

export function salePack(variant, units, price) {
  const size = packSizeOf(variant)
  if (!Number.isInteger(units) || units < size || units % size !== 0) return null
  return {
    variantLabel: packTypeOf(variant) + ' x ' + size + ' · ' + variant.label,
    quantity: units / size,
    inventoryQuantity: units,
    unitPrice: Math.round(price * 100 * size) / 100,
  }
}

// Los pedidos anteriores a la venta por bulto ya expresan su cantidad en unidades.
export const inventoryUnits = item => item.inventoryQuantity ?? item.quantity
