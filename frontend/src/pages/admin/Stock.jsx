import { packSizeOf } from '../../packs.js'
import { useEffect, useState } from 'react'
import { Boxes, RefreshCw } from 'lucide-react'
import { adminRequest } from '../../api/admin.js'

export default function Stock() {
  const [products, setProducts] = useState([])
  const [forms, setForms] = useState({})
  const [movements, setMovements] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const [reload, setReload] = useState(0)
  useEffect(() => { adminRequest('/admin/products?limit=100').then((data) => setProducts(data.items)).catch((e) => setError(e.message)) }, [reload])

  function updateField(id, field, value) {
    setForms((current) => ({ ...current, [id]: { delta: '', reason: '', ...current[id], [field]: value } }))
  }
  async function adjust(variant) {
    const form = forms[variant._id]
    if (!form?.delta || !form.reason?.trim()) { setError('Indicá un ajuste distinto de cero y el motivo.'); return }
    setBusy(variant._id); setError(''); setNotice('')
    try {
      const result = await adminRequest(`/admin/variants/${variant._id}/stock`, { method: 'POST', body: { delta: Number(form.delta), reason: form.reason } })
      setNotice(`${variant.sku}: stock actualizado a ${result.variant.stock}.`)
      setForms((current) => ({ ...current, [variant._id]: { delta: '', reason: '' } }))
      setReload((n) => n + 1)
    } catch (e) { setError(e.message) } finally { setBusy('') }
  }
  async function toggleMovements(id) {
    if (movements[id]) { setMovements((current) => ({ ...current, [id]: null })); return }
    try {
      const data = await adminRequest(`/admin/variants/${id}/stock-movements?limit=10`)
      setMovements((current) => ({ ...current, [id]: data.items }))
    } catch (e) { setError(e.message) }
  }

  const variants = products.flatMap((product) => (product.variants || []).map((variant) => ({ ...variant, productName: product.name, category: product.category?.name })))
  const empty = variants.filter(v => v.stock === 0).length
  const reserved = variants.filter(v => v.stock > 0 && v.stock === v.reservedStock).length
  return <div className="admin-screen"><header className="admin-title"><div><span className="eyebrow">INVENTARIO</span><h1>Control de <em>stock.</em></h1><p>Registrá entradas y salidas en unidades físicas, incluso si se venden por caja o pack. No se permite descontar unidades reservadas.</p></div><button className="admin-refresh" onClick={() => setReload((n) => n + 1)}><RefreshCw size={15} /> Actualizar</button></header>
    {error && <div className="admin-message error">{error}</div>}{notice && <div className="admin-message success">{notice}</div>}
    {variants.length > 0 && <section className="admin-panel">
      <h2>Disponibilidad de las presentaciones cargadas</h2>
      <p>{empty} sin existencias · {reserved} con todas las unidades reservadas</p>
      {empty > 0 && <p>Para cargar el inventario inicial de una presentación con stock cero, ingresá la cantidad física como ajuste positivo y escribí «Inventario inicial» como motivo.</p>}
    </section>}
    <section className="admin-panel"><div className="admin-panel-heading"><Boxes size={18} /><div><h2>Presentaciones</h2><p>{variants.length} variantes con inventario.</p></div></div><div className="stock-list">{variants.map((variant) => <article className="stock-item" key={variant._id}><div className="stock-item-heading"><div><b>{variant.productName} · {variant.label}</b><small>{variant.category} · SKU {variant.sku}</small></div><div className="stock-count"><strong>{variant.stock}</strong><small>disponibles {Math.max(0, variant.stock - (variant.reservedStock || 0))} · reservadas {variant.reservedStock || 0} · {Math.floor(Math.max(0, variant.stock - (variant.reservedStock || 0)) / packSizeOf(variant))} bultos completos de {packSizeOf(variant)}</small></div></div><div className="stock-adjust"><label>Ajuste (+ entrada / − salida)<input type="number" step="1" value={forms[variant._id]?.delta ?? ''} onChange={(e) => updateField(variant._id, 'delta', e.target.value)} placeholder="Ej. 24 o -3" /></label><label>Motivo<input value={forms[variant._id]?.reason ?? ''} onChange={(e) => updateField(variant._id, 'reason', e.target.value)} placeholder="Compra recibida, rotura…" /></label><button className="button button-dark" disabled={busy === variant._id} onClick={() => adjust(variant)}>{busy === variant._id ? 'Guardando…' : 'Registrar ajuste'}</button><button className="movement-toggle" onClick={() => toggleMovements(variant._id)}>{movements[variant._id] ? 'Ocultar historial' : 'Ver historial'}</button></div>{Array.isArray(movements[variant._id]) && <div className="movement-list">{movements[variant._id].map((movement) => <div key={movement._id}><span>{new Date(movement.createdAt).toLocaleString('es-AR')}</span><b className={movement.delta > 0 ? 'positive-delta' : 'negative-delta'}>{movement.delta > 0 ? '+' : ''}{movement.delta}</b><span>{movement.reason}</span><small>{movement.createdBy?.name || 'Admin'}</small></div>)}{!movements[variant._id].length && <small>Sin movimientos todavía.</small>}</div>}</article>)}{!variants.length && <p className="admin-empty-note">Todavía no hay presentaciones. Crealas desde Productos.</p>}</div></section>
  </div>
}
