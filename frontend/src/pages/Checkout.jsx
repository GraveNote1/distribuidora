import { orderLine } from '../packs.js'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, Clock3, CreditCard, Download, LockKeyhole, MapPin, PackageCheck, Printer, ShieldCheck, Truck } from 'lucide-react'
import { profileApi } from '../api/profile.js'
import { ordersApi } from '../api/orders.js'
import { readCart, writeCart } from '../cart.js'

const money = (value) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(value || 0)
const labels = { pending_payment: 'Esperando confirmación de Mercado Pago', pending_delivery: 'Pedido confirmado · pago contra entrega', paid: 'Pago confirmado', payment_review: 'Pago recibido · requiere revisión del administrador', expired: 'El plazo de pago venció y se liberó el stock. Podés crear otro pedido.', cancelled: 'El pedido fue cancelado.', preparing: 'Estamos preparando tu pedido.', on_the_way: 'Tu pedido está en camino.', delivered: 'Pedido entregado.' }

function Voucher({ order }) {
  const id = String(order.id || order._id)
  const receipt = order.paymentReceipt
  const issuedAt = order.createdAt ? new Date(order.createdAt).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' }) : new Date().toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })
  return <article className="checkout-voucher" aria-label="Comprobante de pedido">
    <div className="voucher-top"><span className="brand-mark"><span /><span /><span /></span><div><b>ALMACÉN DISTRIBUIDORA</b><small>Comprobante de pedido</small></div><span className={`voucher-status ${order.paymentStatus === 'approved' || order.status === 'paid' ? 'is-paid' : ''}`}>{order.status === 'paid' ? 'PAGADO' : order.status === 'pending_delivery' ? 'A PAGAR AL RECIBIR' : (order.paymentStatus || order.status).replaceAll('_', ' ').toUpperCase()}</span></div>
    <div className="voucher-id"><span>N.º DE PEDIDO</span><strong>{id.slice(-10).toUpperCase()}</strong><small>Emitido el {issuedAt}</small></div>
    <div className="voucher-items">{(order.items || []).map((item, index) => <div key={`${item.variant || item.sku || index}`}><span><b>{item.quantity} × {item.productName || item.name}</b><small>{item.variantLabel || item.detail || ''}</small></span><strong>{money(item.lineTotal ?? (item.unitPrice || item.price || 0) * item.quantity)}</strong></div>)}</div>
    <div className="voucher-total"><span>Total del pedido</span><strong>{money(order.total)}</strong></div>
    <div className="voucher-payment"><span>Método de pago</span><b>{order.paymentMethod === 'online' ? 'Mercado Pago' : 'Pago contra entrega'}</b>{order.paymentMethod === 'online' && (receipt ? <><span>Datos de la transacción de Mercado Pago</span>{receipt.id && <small>Operación <code>{receipt.id}</code></small>}<small>Estado <b>{receipt.status || order.paymentStatus || 'Pendiente'}</b></small>{receipt.method && <small>Medio <b>{receipt.method}</b></small>}{receipt.approvedAt && <small>Fecha de acreditación <b>{new Date(receipt.approvedAt).toLocaleString('es-AR')}</b></small>}{receipt.amount > 0 && <small>Monto informado por Mercado Pago <b>{money(receipt.amount)}</b></small>}{receipt.installments && <small>Cuotas <b>{receipt.installments}</b></small>}{receipt.payerEmail && <small>Email del pagador <b>{receipt.payerEmail}</b></small>}{receipt.cardLastFour && <small>Tarjeta terminada en <b>•••• {receipt.cardLastFour}</b></small>}{receipt.receiptUrl && <a href={receipt.receiptUrl} target="_blank" rel="noreferrer">Abrir comprobante oficial de Mercado Pago <ArrowRight size={14} /></a>}</> : <small>El detalle aparecerá cuando Mercado Pago confirme la operación.</small>)}</div>
    <div className="voucher-address"><MapPin size={15} /><span>{[order.deliveryAddress?.street, order.deliveryAddress?.city, order.deliveryAddress?.zone].filter(Boolean).join(', ') || 'Dirección informada en el pedido'}</span></div>
    <footer>Este comprobante confirma el registro del pedido. El estado del pago se valida con Mercado Pago.</footer>
  </article>
}

export default function Checkout() {
  const [items] = useState(readCart)
  const [address, setAddress] = useState({ street: '', city: '', zone: '', notes: '' })
  const [paymentMethod, setPaymentMethod] = useState('online')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [createdOrder, setCreatedOrder] = useState(null)
  const [returnedOrder, setReturnedOrder] = useState(null)
  const total = useMemo(() => items.reduce((sum, item) => sum + (Number(item.price) || 0) * item.quantity, 0), [items])

  useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    const orderId = query.get('order')
    if (orderId && query.get('payment')) {
      let active = true
      let timer
      let attempts = 0
      const refresh = async () => {
        try {
          const data = await ordersApi.get(orderId)
          if (!active) return
          setReturnedOrder(data.order)
          if (data.order.status !== 'pending_payment' && readCart().length) writeCart([])
          if (['pending_payment', 'payment_review'].includes(data.order.status) && attempts++ < 24) timer = window.setTimeout(refresh, 2500)
        } catch (e) { if (active) setError(e.message) }
      }
      refresh()
      return () => { active = false; window.clearTimeout(timer) }
    }
    profileApi.get().then(({ user }) => setAddress({
      street: user.address?.street || '', city: user.address?.city || '',
      zone: user.address?.zone || '', notes: user.address?.notes || '',
    })).catch((e) => setError(e.message))
  }, [])

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const result = await ordersApi.create({ items: items.map(orderLine), paymentMethod, deliveryAddress: address })
      if (result.checkoutUrl) { window.location.assign(result.checkoutUrl); return }
      writeCart([])
      const order = { ...result.order, items: result.order.items ?? items.map((item) => ({ productName: item.name, variantLabel: item.detail, quantity: item.quantity, unitPrice: item.price, lineTotal: item.price * item.quantity })), deliveryAddress: address }
      setCreatedOrder(order)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  if (returnedOrder || createdOrder) {
    const order = returnedOrder || createdOrder
    const confirmed = ['paid', 'pending_delivery', 'preparing', 'on_the_way', 'delivered'].includes(order.status)
    return <main className="checkout-result"><section className="checkout-result-heading"><span className="checkout-result-icon"><Check size={24} /></span><div><span className="eyebrow">{order.status === 'paid' ? 'PAGO CONFIRMADO' : 'PEDIDO REGISTRADO'}</span><h1>{confirmed ? <>¡Gracias por tu <em>compra!</em></> : <>Tu pedido está <em>en proceso.</em></>}</h1><p>{labels[order.status] || 'El pedido se registró. Estamos consultando su estado.'}</p></div></section>
      {error && <div className="admin-message error">{error}</div>}
      <div className="checkout-result-grid"><div className="checkout-result-details"><Voucher order={order} /><div className="checkout-result-actions"><a className="button button-dark" href="/mis-pedidos">Ver mis pedidos <ArrowRight size={16} /></a><button className="button button-outline" onClick={() => window.print()}><Printer size={16} /> Imprimir comprobante</button><button className="button button-outline" onClick={() => window.print()}><Download size={16} /> Guardar como PDF</button></div></div><aside className="checkout-assurance"><span><ShieldCheck size={19} /></span><h2>Compra protegida</h2><p>La confirmación de Mercado Pago se verifica en el servidor. Este comprobante queda asociado a tu pedido y a la referencia de pago.</p><div><PackageCheck size={17} /> Seguimiento desde Mis pedidos</div><div><LockKeyhole size={17} /> Datos de pago protegidos por Mercado Pago</div></aside></div>
    </main>
  }

  if (!items.length && !new URLSearchParams(window.location.search).get('order')) return <main className="checkout-empty"><section><span className="eyebrow">CHECKOUT</span><h1>Tu carrito está <em>vacío.</em></h1><p>Agregá productos antes de confirmar el pedido.</p><a className="button button-dark" href="/catalogo">Ir al catálogo <ArrowRight size={16} /></a></section></main>

  return <main className="catalog-section checkout-page"><div className="checkout-intro"><div><span className="eyebrow"><span className="eyebrow-dot" /> COMPRA SEGURA</span><h1>Un último paso,<br />y lo llevamos <em>a tu puerta.</em></h1></div><div className="checkout-steps"><span className="done"><Check size={14} /> Carrito</span><i /><span className="active">2&nbsp; Checkout</span><i /><span>3&nbsp; Confirmación</span></div></div>
    <div className="checkout-promise"><ShieldCheck size={18} /><span><b>Pedido protegido</b><small>Confirmamos el pago directamente con Mercado Pago. Nunca guardamos los datos de tu tarjeta.</small></span><LockKeyhole size={17} /></div>
    {error && <div className="admin-message error">{error}</div>}
    <form className="checkout-layout checkout-redesigned" onSubmit={submit}><section className="checkout-main">
      <div className="admin-panel checkout-panel checkout-card"><div className="checkout-card-heading"><span className="checkout-icon"><Truck size={19} /></span><div><span className="eyebrow">01 · ENTREGA</span><h2>¿Dónde lo recibís?</h2><p>Completá la dirección para coordinar el reparto.</p></div></div><div className="checkout-address-grid"><label>Calle y altura<input required minLength="2" maxLength="120" placeholder="Ej. San Martín 1234" value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} /></label><label>Ciudad<input required minLength="2" maxLength="80" placeholder="Tu ciudad" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} /></label><label>Barrio o zona<input maxLength="80" placeholder="Opcional" value={address.zone} onChange={(e) => setAddress({ ...address, zone: e.target.value })} /></label><label className="checkout-wide">Indicaciones para la entrega<input maxLength="300" placeholder="Piso, timbre, horario…" value={address.notes} onChange={(e) => setAddress({ ...address, notes: e.target.value })} /></label></div></div>
      <div className="admin-panel checkout-panel checkout-card"><div className="checkout-card-heading"><span className="checkout-icon"><CreditCard size={19} /></span><div><span className="eyebrow">02 · PAGO</span><h2>Elegí cómo pagar</h2><p>Seleccioná el método que te resulte más cómodo.</p></div></div><label className={paymentMethod === 'online' ? 'payment-choice selected' : 'payment-choice'}><input type="radio" name="paymentMethod" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} /><span className="payment-choice-logo mp-logo">MP</span><span><b>Mercado Pago</b><small>Tarjetas y otros medios en un entorno seguro.</small></span><Check className="payment-check" size={19} /></label><label className={paymentMethod === 'on_delivery' ? 'payment-choice selected' : 'payment-choice'}><input type="radio" name="paymentMethod" checked={paymentMethod === 'on_delivery'} onChange={() => setPaymentMethod('on_delivery')} /><span className="payment-choice-logo"><Truck size={20} /></span><span><b>Pago contra entrega</b><small>Pagás cuando recibís tu pedido.</small></span><Check className="payment-check" size={19} /></label><div className="reservation-note"><Clock3 size={15} />{paymentMethod === 'online' ? ' Reservamos el stock por 30 minutos mientras completás el pago.' : ' El pedido se confirma ahora y pagás cuando lo recibís.'}</div></div>
    </section><aside className="admin-panel checkout-summary checkout-card checkout-summary-redesigned"><div className="checkout-summary-title"><div><span className="eyebrow">TU COMPRA</span><h2>Resumen del pedido</h2></div><span className="checkout-item-count">{items.reduce((sum, item) => sum + item.quantity, 0)} {items.reduce((sum, item) => sum + item.quantity, 0) === 1 ? 'bulto' : 'bultos'}</span></div><div className="checkout-lines">{items.map((item) => <div key={item.id}><span><b>{item.quantity} × {item.name}</b><small>{item.detail} · {item.quantity * item.packSize} unidades</small></span><strong>{money(item.price * item.quantity)}</strong></div>)}</div><div className="checkout-total"><span>Total estimado</span><strong>{money(total)}</strong></div><small className="checkout-total-note">El monto final se calcula con los precios actuales del servidor.</small><button className="button button-dark checkout-submit" data-mp-checkout-cta={paymentMethod === 'online' ? 'checkout-pro' : undefined} disabled={busy}>{busy ? 'Preparando pedido…' : paymentMethod === 'online' ? 'Continuar a Mercado Pago' : 'Confirmar pedido'} <ArrowRight size={17} /></button><div className="checkout-secure-note"><LockKeyhole size={13} />{paymentMethod === 'online' ? ' Pago protegido por Mercado Pago' : ' Pago al momento de la entrega'}</div></aside></form>
  </main>
}
