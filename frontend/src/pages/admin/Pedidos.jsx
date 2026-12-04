import { useEffect, useState } from 'react'
import { Archive, ChevronLeft, ChevronRight, ClipboardList, RefreshCw, Search, Trash2 } from 'lucide-react'
import { adminRequest } from '../../api/admin.js'
import ExportOrders from '../../components/ExportOrders.jsx'

const statuses = {
  pending_payment: 'Esperando pago', pending_delivery: 'Contra entrega', paid: 'Pagado',
  preparing: 'Preparando', on_the_way: 'En camino', payment_review: 'Pago para revisar',
  delivered: 'Entregado', cancelled: 'Cancelado', expired: 'Vencido',
}
const cleanable = new Set(['pending_payment', 'delivered', 'cancelled', 'expired'])
const money = (value) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(value || 0)
const shortId = (id) => id ? `#${id.slice(-8).toUpperCase()}` : '—'

export { money, shortId, statuses }

export default function Pedidos() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ items: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [cleaning, setCleaning] = useState(false)
  const [notice, setNotice] = useState('')

  async function archiveOrder(order) {
    const confirmation = order.status === 'pending_payment'
      ? 'El pedido se cancelará, se liberará el stock reservado y se quitará de las listas. Si Mercado Pago confirma el pago después, volverá a aparecer para revisión. ¿Continuar?'
      : '¿Querés quitar este pedido cerrado de las listas? Se conservarán los datos del pago y el historial.'
    if (!window.confirm(confirmation)) return
    try { await adminRequest(`/admin/orders/${order._id}`, { method: 'DELETE' }); setNotice(order.status === 'pending_payment' ? 'Pedido cancelado, reserva liberada y pedido archivado.' : 'Pedido archivado.'); setReload((n) => n + 1) }
    catch (e) { setError(e.message) }
  }

  async function cleanupClosed() {
    if (!window.confirm('Se cancelarán y archivarán los pedidos en espera de pago, liberando su stock reservado. También se archivarán los entregados, cancelados y vencidos. Los pedidos en preparación o camino permanecerán. ¿Continuar?')) return
    setCleaning(true); setError(''); setNotice('')
    try { const result = await adminRequest('/admin/orders/cleanup', { method: 'DELETE' }); setNotice(`${result.archivedCount} pedidos archivados.`); setPage(1); setReload((n) => n + 1) }
    catch (e) { setError(e.message) }
    finally { setCleaning(false) }
  }
  const loadOrders = async (query) => (await adminRequest(`/admin/orders/export?${new URLSearchParams(query)}`)).items
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (search.trim()) params.set('search', search.trim())
      if (status) params.set('status', status)
      setLoading(true); setError('')
      adminRequest(`/admin/orders?${params}`).then(setResult).catch((e) => setError(e.message)).finally(() => setLoading(false))
    }, search ? 250 : 0)
    return () => clearTimeout(timer)
  }, [search, status, page, reload])

  return <div className="admin-screen"><header className="admin-title"><div><span className="eyebrow">OPERACIONES</span><h1>Pedidos <em>activos.</em></h1><p>Consultá pedidos y archivá los que ya se cerraron.</p></div><div className="order-detail-actions"><button className="admin-refresh" disabled={cleaning} onClick={cleanupClosed}><Archive size={15} /> {cleaning ? 'Limpiando…' : 'Limpiar cerrados'}</button><button className="admin-refresh" onClick={() => setReload((n) => n + 1)}><RefreshCw size={15} /> Actualizar</button></div></header>
    {error && <div className="admin-message error">{error}</div>}
    {notice && <div className="admin-message">{notice}</div>}
    <ExportOrders loadOrders={loadOrders} />
    <section className="admin-panel"><div className="order-filters"><label className="search-box"><Search size={16} /><input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value) }} placeholder="Buscar por cliente o número de pedido" /></label><select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value) }}><option value="">Todos los estados activos</option>{Object.entries(statuses).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></div>
      <div className="admin-table-wrap"><table className="admin-table orders-table"><thead><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Pago</th><th>Estado</th><th>Total</th><th></th></tr></thead><tbody>{result.items.map((order) => <tr key={order._id}><td><a className="customer-name-link" href={`/admin/pedidos/${order._id}`}>{shortId(order._id)}</a></td><td>{new Date(order.createdAt).toLocaleDateString('es-AR')}</td><td><b>{order.customerSnapshot?.name || order.customer?.name || 'Cliente'}</b><small>{order.customerSnapshot?.businessName || order.customer?.businessName || order.customerSnapshot?.email || ''}</small></td><td>{order.paymentMethod === 'online' ? 'Mercado Pago' : 'Contra entrega'}</td><td><span className="order-status-pill">{statuses[order.status] || order.status}</span></td><td><b>{money(order.total)}</b></td><td><a className="order-open-link" href={`/admin/pedidos/${order._id}`}>Ver</a>{cleanable.has(order.status) && <button className="order-delete-button" title={order.status === 'pending_payment' ? 'Cancelar y archivar pedido' : 'Archivar pedido cerrado'} aria-label={order.status === 'pending_payment' ? 'Cancelar y archivar pedido' : 'Archivar pedido cerrado'} onClick={() => archiveOrder(order)}><Trash2 size={14} /></button>}</td></tr>)}{!loading && !result.items.length && <tr><td colSpan="7" className="table-empty"><ClipboardList size={23} /><b>No hay pedidos para mostrar.</b><small>Probá con otro estado o revisá los pedidos activos.</small></td></tr>}</tbody></table></div>
      {loading && <p className="order-loading">Cargando pedidos…</p>}
      <div className="admin-pagination"><span>{result.total} pedidos activos · Página {result.page} de {result.pages}</span><div><button disabled={page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))}><ChevronLeft size={16} /> Anterior</button><button disabled={page >= result.pages} onClick={() => setPage((n) => n + 1)}>Siguiente <ChevronRight size={16} /></button></div></div>
    </section>
  </div>
}
