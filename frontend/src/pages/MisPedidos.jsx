import { useEffect, useState } from 'react'
import { Archive, ArrowRight, ClipboardList, LoaderCircle, Trash2 } from 'lucide-react'
import { ordersApi } from '../api/orders.js'
import ExportOrders from '../components/ExportOrders.jsx'

const money = (value) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(value || 0)
const states = { pending_payment: 'Esperando pago', pending_delivery: 'Confirmado · contra entrega', paid: 'Pagado', preparing: 'Preparando', on_the_way: 'En camino', delivered: 'Entregado', cancelled: 'Cancelado', expired: 'Venció', payment_review: 'Pago para revisar' }
const removable = new Set(['pending_payment', 'delivered', 'cancelled', 'expired'])

export default function MisPedidos() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  useEffect(() => { ordersApi.mine().then((result) => setOrders(result.items)).catch((e) => setError(e.message)).finally(() => setLoading(false)) }, [reload])

  async function removeOrder(order) {
    const confirmation = order.status === 'pending_payment'
      ? 'El pedido se cancelará y se liberará el stock reservado. Si Mercado Pago confirma el pago después, volverá a aparecer para revisión. ¿Continuar?'
      : '¿Borrar este pedido cerrado de tu historial? Se conservarán los registros de pago y stock.'
    if (!window.confirm(confirmation)) return
    setError(''); setNotice('')
    try { await ordersApi.archive(order._id); setNotice(order.status === 'pending_payment' ? 'Pedido cancelado, reserva liberada y pedido quitado del historial.' : 'Pedido quitado de tu historial.'); setReload((value) => value + 1) }
    catch (e) { setError(e.message) }
  }

  async function clearClosedOrders() {
    if (!window.confirm('Se cancelarán y quitarán los pedidos en espera de pago, y se limpiarán los entregados, cancelados y vencidos. Se liberará el stock reservado; los pedidos en preparación o camino permanecerán. ¿Continuar?')) return
    setBusy(true); setError(''); setNotice('')
    try { const result = await ordersApi.archiveClosed(); setNotice(`${result.archivedCount} pedidos quitados de tu historial.`); setReload((value) => value + 1) }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  const loadOrders = async (query) => (await ordersApi.export(query)).items
  return <main className="catalog-section my-orders-page"><div className="section-heading"><div><span className="eyebrow">TU CUENTA</span><h2>Mis <em>pedidos.</em></h2></div><p>Consultá el estado y el detalle de tus compras.</p></div>
    {error && <div className="admin-message error">{error}</div>}
    {notice && <div className="admin-message">{notice}</div>}
    <ExportOrders loadOrders={loadOrders} />
    {!loading && Boolean(orders.some((order) => removable.has(order.status))) && <div className="my-orders-actions"><span>Podés cancelar y quitar pedidos en espera de pago, además de limpiar pedidos cerrados. Los que están en preparación o camino se mantienen.</span><button className="button button-outline" disabled={busy} onClick={clearClosedOrders}><Archive size={15} />{busy ? 'Limpiando…' : 'Limpiar pedidos'}</button></div>}
    {loading && <div className="catalog-loading"><LoaderCircle size={22} /><span>Cargando tus pedidos…</span></div>}
    {!loading && !error && !orders.length && <div className="empty-state"><ClipboardList size={24} /><b>Todavía no hiciste pedidos.</b><span>Cuando confirmes una compra, va a aparecer acá.</span><a className="button button-dark" href="/catalogo">Ver catálogo <ArrowRight size={15} /></a></div>}
    {!loading && !error && Boolean(orders.length) && <div className="my-order-list">{orders.map((order) => <article className="my-order-card" key={order._id}><div><span className="eyebrow">PEDIDO · {String(order._id).slice(-8).toUpperCase()}</span><b>{new Date(order.createdAt).toLocaleString('es-AR')}</b><small>{order.items.length} productos · {order.paymentMethod === 'online' ? 'Mercado Pago' : 'Pago contra entrega'}</small></div><span className="order-status-pill">{states[order.status] || order.status}</span><strong>{money(order.total)}</strong><a href={`/checkout?payment=status&order=${order._id}`}>Ver estado <ArrowRight size={14} /></a>{removable.has(order.status) && <button className="order-delete-button" aria-label="Borrar pedido del historial" title={order.status === 'pending_payment' ? 'Cancelar y borrar pedido' : 'Borrar del historial'} onClick={() => removeOrder(order)}><Trash2 size={15} /> Borrar</button>}</article>)}</div>}
  </main>
}
