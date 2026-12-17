import { bulkOffer } from '../../packs.js'
import { useEffect, useState } from 'react'
import { ArrowRight, Plus, RefreshCw, Tag } from 'lucide-react'
import { adminRequest } from '../../api/admin.js'

const money = (n) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(n || 0)

export default function Productos() {
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    Promise.all([adminRequest('/admin/categories'), adminRequest('/admin/products?limit=100')])
      .then(([categoryData, productData]) => { setCategories(categoryData.categories); setProducts(productData.items) })
      .catch((e) => setError(e.message))
  }, [reload])

  async function addCategory(event) {
    event.preventDefault(); const formElement = event.currentTarget; setError(''); setMessage(''); setBusy(true)
    const form = new FormData(event.currentTarget)
    try { await adminRequest('/admin/categories', { method: 'POST', body: { name: form.get('name') } }); formElement.reset(); setMessage('Categoría creada.'); setReload((n) => n + 1) }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function addProduct(event) {
    event.preventDefault(); const formElement = event.currentTarget; setError(''); setMessage(''); setBusy(true)
    const form = new FormData(event.currentTarget)
    let createdProduct
    try {
      const result = await adminRequest('/admin/products', { method: 'POST', body: { name: form.get('name'), brand: form.get('brand'), category: form.get('category'), description: form.get('description'), image: form.get('image') } })
      createdProduct = result.product
      await adminRequest(`/admin/products/${createdProduct._id}/variants`, { method: 'POST', body: { sku: form.get('sku'), label: form.get('label'), packSize: Number(form.get('packSize')), packType: form.get('packType'), price: Number(form.get('price')), priceWholesale: form.get('priceWholesale') ? Number(form.get('priceWholesale')) : undefined } })
      formElement.reset(); setMessage('Producto y primera presentación creados.'); setReload((n) => n + 1)
    } catch (e) {
      setError(createdProduct ? `Producto creado, pero falló la presentación: ${e.message}` : e.message)
      setReload((n) => n + 1)
    } finally { setBusy(false) }
  }

  async function toggleProduct(product) {
    setError(''); setMessage('')
    try { await adminRequest(`/admin/products/${product._id}`, { method: 'PATCH', body: { active: !product.active } }); setReload((n) => n + 1) }
    catch (e) { setError(e.message) }
  }
  async function toggleCategory(category) {
    setError(''); setMessage('')
    try { await adminRequest(`/admin/categories/${category._id}`, { method: 'PATCH', body: { active: !category.active } }); setReload((n) => n + 1) }
    catch (e) { setError(e.message) }
  }
  async function archiveProduct(product) {
    if (!window.confirm(`¿Desactivar ${product.name} y sus presentaciones?`)) return
    setError('')
    try { await adminRequest(`/admin/products/${product._id}`, { method: 'DELETE' }); setMessage('Producto desactivado.'); setReload((n) => n + 1) }
    catch (e) { setError(e.message) }
  }

  return <div className="admin-screen">
    <header className="admin-title"><div><span className="eyebrow">CATÁLOGO</span><h1>Productos y <em>categorías.</em></h1><p>Creá productos con su primera presentación y mantené el catálogo.</p></div><button className="admin-refresh" onClick={() => setReload((n) => n + 1)}><RefreshCw size={15} /> Actualizar</button></header>
    {error && <div className="admin-message error">{error}</div>}{message && <div className="admin-message success">{message}</div>}
    <section className="admin-panel"><div className="admin-panel-heading"><Tag size={18} /><div><h2>Nueva categoría</h2><p>Las categorías activas aparecen en el catálogo.</p></div></div><form className="admin-inline-form" onSubmit={addCategory}><input name="name" required minLength="2" maxLength="80" placeholder="Ej. Cervezas" /><button className="button button-dark" disabled={busy}><Plus size={15} /> Crear categoría</button></form><div className="admin-chip-list">{categories.map((category) => <span className={category.active ? 'admin-chip' : 'admin-chip inactive'} key={category._id}>{category.name}<button onClick={() => toggleCategory(category)}>{category.active ? 'Desactivar' : 'Activar'}</button></span>)}</div></section>
    <section className="admin-panel"><div className="admin-panel-heading"><Plus size={18} /><div><h2>Agregar producto</h2><p>El alta incluye una presentación inicial con SKU y precio.</p></div></div><form className="admin-form-grid" onSubmit={addProduct}><label>Nombre<input name="name" required minLength="2" maxLength="120" /></label><label>Marca<input name="brand" maxLength="80" /></label><label>Categoría<select name="category" required defaultValue=""><option value="" disabled>Elegí categoría</option>{categories.filter((c) => c.active).map((c) => <option value={c._id} key={c._id}>{c.name}</option>)}</select></label><label>Imagen (URL)<input name="image" type="url" placeholder="https://…" /></label><label className="wide">Descripción<input name="description" maxLength="2000" /></label><label>SKU<input name="sku" required maxLength="50" /></label><label>Envase<input name="label" required placeholder="Lata 473 ml" /></label><label>Bulto<select name="packType"><option>Caja</option><option>Pack</option></select></label><label>Unidades por bulto<input name="packSize" type="number" min="2" max="200" defaultValue="12" required /></label><label>Precio por unidad<input name="price" type="number" min="0" step="0.01" required /></label><label>Precio mayorista por unidad<input name="priceWholesale" type="number" min="0" step="0.01" /></label><button className="button button-dark wide" disabled={busy}>{busy ? 'Guardando…' : 'Crear producto'} <ArrowRight size={15} /></button></form></section>
    <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Catálogo actual</h2><p>{products.length} productos en esta página.</p></div></div><div className="admin-product-list">{products.map((product) => <article className="admin-product" key={product._id}><div className="admin-product-main"><div><b>{product.brand ? `${product.brand} · ` : ''}{product.name}</b><small>{product.category?.name ?? 'Sin categoría'} · {product.active ? 'Activo' : 'Inactivo'}</small></div><div className="admin-row-actions"><button onClick={() => toggleProduct(product)}>{product.active ? 'Desactivar' : 'Activar'}</button><button className="danger-action" onClick={() => archiveProduct(product)}>Baja</button></div></div>{product.variants?.length ? <div className="admin-variants">{product.variants.map((variant) => <div key={variant._id}><span><b>{bulkOffer(variant).detail}</b><small>SKU {variant.sku} · Stock {variant.stock} unidades · {variant.active ? 'activa' : 'inactiva'}</small></span><strong>{money(bulkOffer(variant).price)}</strong></div>)}</div> : <p className="admin-empty-note">Sin presentaciones cargadas.</p>}</article>)}{!products.length && <p className="admin-empty-note">Todavía no hay productos.</p>}</div></section>
  </div>
}
