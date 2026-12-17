import ProductPhoto from '../components/ProductPhoto.jsx'
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { readCart, writeCart } from '../cart.js'
import { useState } from 'react'
const money = (value) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(value || 0)
export default function Carrito() {
  const [items, setItems] = useState(readCart)
  function save(next) { setItems(next); writeCart(next) }
  function change(id, amount) { save(items.map((item) => item.id === id ? { ...item, quantity: item.quantity + amount } : item).filter((item) => item.quantity > 0)) }
  const total = items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0)
  return <main className="catalog-section cart-page"><div className="section-heading"><div><div className="eyebrow">TU PEDIDO</div><h2>El carrito.<br /><em>Revisalo tranquilo.</em></h2></div><p>Cada cantidad corresponde a un bulto completo.</p></div>
    {!items.length ? <div className="empty-state"><ShoppingBag size={25} /><b>Tu pedido está esperando.</b><span>Sumá productos del catálogo para empezar.</span><a className="button button-dark" href="/catalogo">Ir al catálogo <ArrowRight size={15} /></a></div> : <div className="cart-page-content"><div className="cart-list">{items.map((item) => <article className="cart-row" key={item.id}><div className={`cart-thumb ${item.color}`}><ProductPhoto item={item} /></div><div className="cart-product"><b>{item.name}</b><span>{item.detail} · {item.quantity * item.packSize} unidades</span><strong>{money(item.price * item.quantity)}</strong></div><div className="quantity-control"><button onClick={() => change(item.id, -1)} aria-label="Quitar bulto"><Minus size={13} /></button><span>{item.quantity}</span><button disabled={item.quantity >= item.limit} onClick={() => change(item.id, 1)} aria-label="Agregar bulto"><Plus size={13} /></button></div><button className="remove-button" onClick={() => save(items.filter((line) => line.id !== item.id))} aria-label="Eliminar producto"><Trash2 size={15} /></button></article>)}</div><aside className="cart-summary"><span>RESUMEN</span><div><span>Subtotal</span><strong>{money(total)}</strong></div><small>El envío se coordina al confirmar el pedido.</small><a className="button button-dark" href="/checkout">Continuar <ArrowRight size={15} /></a></aside></div>}
  </main>
}
