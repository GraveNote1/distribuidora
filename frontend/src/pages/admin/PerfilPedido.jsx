import { useEffect, useState } from 'react'
import { ArrowLeft, FileDown, MapPin, PackageCheck, Printer, UserRound } from 'lucide-react'
import { adminRequest } from '../../api/admin.js'
import { money, shortId, statuses } from './Pedidos.jsx'

export default function PerfilPedido({ orderId }) {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    adminRequest(`/admin/orders/${orderId}`).then((data) => setOrder(data.order)).catch((e) => setError(e.message))
  }, [orderId])

  function printOrder() {
    const previousTitle = document.title
    document.title = `Pedido-${shortId(order?._id).replace('#', '')}`
    window.print()
    document.title = previousTitle
  }

  if (error) return <div className="admin-screen"><a className="back-link" href="/admin/pedidos"><ArrowLeft size={16} /> Volver a pedidos</a><div className="admin-message error">{error}</div></div>
  if (!order) return <div className="admin-screen"><p className="order-loading">Cargando pedido…</p></div>
  const customer = order.customerSnapshot || order.customer || {}
  const address = order.deliveryAddress || {}
  return <div className="admin-screen order-detail-screen"><div className="order-detail-actions"><a className="back-link no-print" href="/admin/pedidos"><ArrowLeft size={16} /> Volver a pedidos activos</a><button className="button button-dark no-print" onClick={printOrder}><Printer size={16} /><FileDown size={15} /> Imprimir / Guardar como PDF</button></div>
    <header className="order-detail-heading"><div><span className="eyebrow">FICHA DE PEDIDO</span><h1>Pedido <em>{shortId(order._id)}</em></h1><p>Creado el {new Date(order.createdAt).toLocaleString('es-AR')}</p></div><span className="order-status-pill large">{statuses[order.status] || order.status}</span></header>
    <div className="order-detail-grid"><section className="admin-panel order-info-panel"><div className="admin-panel-heading"><UserRound size={18} /><div><h2>Cliente</h2><p>Datos guardados al confirmar la compra.</p></div></div><dl className="order-facts"><div><dt>Nombre</dt><dd>{customer.name || '—'}</dd></div><div><dt>Negocio</dt><dd>{customer.businessName || '—'}</dd></div><div><dt>Email</dt><dd>{customer.email || '—'}</dd></div><div><dt>Teléfono</dt><dd>{customer.phone || '—'}</dd></div></dl></section>
      <section className="admin-panel order-info-panel"><div className="admin-panel-heading"><MapPin size={18} /><div><h2>Entrega</h2><p>Dirección asociada a este pedido.</p></div></div><dl className="order-facts"><div><dt>Calle</dt><dd>{address.street || '—'}</dd></div><div><dt>Ciudad</dt><dd>{address.city || '—'}</dd></div><div><dt>Barrio o zona</dt><dd>{address.zone || '—'}</dd></div><div><dt>Indicaciones</dt><dd>{address.notes || '—'}</dd></div></dl></section></div>
    <section className="admin-panel order-items-panel"><div className="admin-panel-heading"><PackageCheck size={18} /><div><h2>Productos del pedido</h2><p>{order.items.length} renglones · Método de pago: {order.paymentMethod === 'online' ? 'Mercado Pago' : 'Contra entrega'}</p></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Producto</th><th>SKU</th><th>Precio unitario</th><th>Cantidad</th><th>Subtotal</th></tr></thead><tbody>{order.items.map((item, index) => <tr key={`${item.sku}-${index}`}><td><b>{item.productName}</b><small>{item.variantLabel}</small></td><td>{item.sku}</td><td>{money(item.unitPrice)}</td><td>{item.quantity}</td><td><b>{money(item.lineTotal)}</b></td></tr>)}</tbody><tfoot><tr><td colSpan="4">Total del pedido</td><td><strong>{money(order.total)}</strong></td></tr></tfoot></table></div></section>
    <section className="admin-panel order-history-panel"><div className="admin-panel-heading"><div><h2>Historial de estados</h2><p>Registro de cambios del pedido.</p></div></div>{order.statusHistory?.length ? <ol className="order-timeline">{order.statusHistory.map((entry, index) => <li key={`${entry.status}-${entry.changedAt}-${index}`}><span className="timeline-dot" /><div><b>{statuses[entry.status] || entry.status}</b><small>{entry.changedAt ? new Date(entry.changedAt).toLocaleString('es-AR') : '—'}</small>{entry.note && <p>{entry.note}</p>}</div></li>)}</ol> : <p className="order-empty-history">Sin movimientos registrados.</p>}</section>
  </div>
}
