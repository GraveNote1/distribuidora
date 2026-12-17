import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bulkOffer, orderLine } from '../frontend/src/packs.js'
import { salePack, inventoryUnits } from '../backend/distribuidora-server/server/src/utils/packs.js'

test('el catálogo y el servidor coinciden en cantidades, precios y reservas', () => {
  for (const [sku, size, price, stock] of [
    ['QUI-473', 12, 2100, 17], ['AND-1000', 12, 3853.85, 27],
    ['CCO-2250', 6, 5270, 50], ['CIT-500', 12, 2599, 33], ['FER-750', 6, 19299, 40],
  ]) {
    const variant = { sku, price, available: stock, label: 'Envase' }
    const offer = bulkOffer(variant)
    assert.equal(offer.available, Math.floor(stock / size))
    assert.equal(offer.price, Math.round(price * size * 100) / 100)
    const line = orderLine({ ...offer, id: sku, quantity: offer.available })
    const sale = salePack(variant, line.quantity, price)
    assert.equal(sale.quantity, offer.available)
    assert.equal(sale.variantLabel, offer.detail)
    assert.equal(sale.unitPrice, offer.price)
    assert.equal(inventoryUnits(sale), offer.available * size)
    assert.equal(salePack(variant, size + 1, price), null)
    assert.equal(salePack(variant, 1, price), null)
  }
})
test('tamaño personalizado, límites de compra y pedidos anteriores', () => {
  const variant = { sku: 'TEST', packSize: 24, packType: 'Pack', label: 'Lata', available: 23 }
  assert.equal(bulkOffer(variant).available, 0)
  assert.equal(bulkOffer({ ...variant, available: 500 }).limit, 8)
  assert.equal(salePack(variant, 48, 100).quantity, 2)
  assert.equal(inventoryUnits({ quantity: 7 }), 7)
})
