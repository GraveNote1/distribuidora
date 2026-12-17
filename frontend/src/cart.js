const CART_KEY = 'norte-cart-bultos-v1'
export const readCart = () => {
  try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]') } catch { return [] }
}
export function writeCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items))
  window.dispatchEvent(new Event('norte-cart-updated'))
}
