import { bulkOffer } from '../packs.js'
import ProductPhoto from '../components/ProductPhoto.jsx'
import { useEffect, useMemo, useState } from 'react'
import { Beer, Wine, GlassWater, Milk, CupSoda, Package, Zap, Plus, Search } from 'lucide-react'
import { catalogApi } from '../api/catalog.js'
import { readCart, writeCart } from '../cart.js'

const looks = { cerveza: ['sand', Beer], gaseosa: ['rose', CupSoda], agua: ['mint', GlassWater], alcohol: ['olive', Wine], energizante: ['rose', Zap], jugo: ['mint', Milk] }
function ProductArt({ item }) {
  const Icon = looks[item.art]?.[1] || Package
  return <ProductPhoto item={item} fallback={<Icon aria-hidden="true" size={60} strokeWidth={1.3} />} />
}
const money = (value) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(value || 0)

export default function Catalogo() {
  const [active, setActive] = useState('')
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('buscar') || '')
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [pricesVisible, setPricesVisible] = useState(Boolean(localStorage.getItem('token')))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [cart, setCart] = useState(readCart)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [categoryError, setCategoryError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setCategoryError(false)
    catalogApi.categories({ signal: controller.signal })
      .then(data => setCategories(data.categories || []))
      .catch(() => { if (!controller.signal.aborted) setCategoryError(true) })
    return () => controller.abort()
  }, [retry])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    const timer = window.setTimeout(async () => {
      try {
        const data = await catalogApi.products({
          category: active, search: search.trim(), page,
          token: localStorage.getItem('token'), signal: controller.signal,
        })
        if (controller.signal.aborted) return
        setProducts(data.products || [])
        setPages(data.pagination?.pages || 1)
        setPricesVisible(Boolean(data.pricesVisible))
      } catch (e) {
        if (!controller.signal.aborted) setError(e.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, search ? 250 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [active, search, retry, page])

  const items = useMemo(() => products.flatMap(p => {
    const art = p.category?.trim().toLowerCase().replace(/s$/, '')
    return p.variants.map(v => ({
      ...p, ...v, productId: p.id, ...bulkOffer(v), art, color: looks[art]?.[0] || 'cream',
    }))
  }), [products])
  const hasFilters = active || search.trim()
  function add(item) {
    const next = [...cart]
    const found = next.find((line) => line.id === item.id)
    if ((found?.quantity || 0) >= item.limit) return
    if (found) next[next.indexOf(found)] = { ...item, quantity: found.quantity + 1 }
    else next.push({ ...item, quantity: 1 })
    setCart(next); writeCart(next)
  }
  return <main className="catalog-section" id="catalogo"><div className="section-heading"><div><div className="eyebrow">EL CATÁLOGO</div><h2>Cajas y packs.<br /><em>Venta mayorista.</em></h2></div><p>Los precios son por bulto completo. Cada vez que sumás al pedido, agregás una caja o un pack.</p></div>
    <div className="catalog-tools">
      <div className="category-tabs">
        {[{ name: 'Todos', slug: '' }, ...categories].map(({ name, slug }) =>
          <button key={slug} aria-pressed={active === slug} className={active === slug ? 'category-tab active' : 'category-tab'}
            onClick={() => { setActive(slug); setPage(1) }}>{name}</button>)}
      </div>
      <label className="search-box"><Search size={16} /><input type="search" aria-label="Buscar productos" value={search}
        onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="Buscar productos..." /></label>
    </div>
    {categoryError && !error && <div className="api-alert">No pudimos cargar las categorías.<button onClick={() => setRetry(n => n + 1)}>Reintentar</button></div>}
    {error && <div className="api-alert"><span>{error}</span><button onClick={() => setRetry((n) => n + 1)}>Reintentar</button></div>}
    {loading && <div role="status">
      <p className="catalog-progress">Cargando productos…</p>
      <div className="product-grid" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => <div className="catalog-placeholder" key={i}><div className="product-image" /></div>)}
      </div>
    </div>}
    {!loading && !error && items.length > 0 && <p className="bundle-note">Imágenes ilustrativas. Consultá la cantidad por bulto en cada presentación.</p>}
    {!loading && !error && <div className="product-grid">{items.map(p => {
      const quantity = cart.find(line => line.id === p.id)?.quantity || 0
      return <article className="product-card" key={p.id}>
        <div className={'product-image ' + p.color}>
          <span className="product-brand">{p.brand}</span>
          <span className="product-art"><ProductArt item={p} /></span>
          <span className="pack-label">{p.available > 0 ? p.available + ' ' + p.packType.toLowerCase() + (p.available === 1 ? '' : 's') : 'Sin stock'}</span>

        </div>
        <div className="product-info">
          <div><h3>{p.name}</h3><p>{p.detail}</p></div>
          <div className="product-price">{pricesVisible ? <strong>{money(p.price)} <small>por {p.packType.toLowerCase()}</small></strong> : <a href="/ingresar">Ingresá para ver precio</a>}</div>
        </div>
        {pricesVisible && p.available > 0 && <button className="bulk-add" disabled={quantity >= p.limit}
          onClick={() => add(p)} aria-label={'Agregar ' + p.packType.toLowerCase() + ' de ' + p.name}>
          {quantity < p.limit && <Plus size={16} />}
          {quantity >= p.limit ? 'Máximo en pedido' : 'Sumar ' + p.packType.toLowerCase()}
          {quantity > 0 && <b>{quantity}</b>}
        </button>}
      </article>
    })}</div>}
    {!loading && !error && items.length === 0 && <div className="empty-state"><Search size={23} /><b>{hasFilters ? 'No encontramos productos' : 'Estamos preparando el catálogo'}</b><span>{hasFilters ? 'Probá con otro nombre o categoría.' : 'Los productos aparecerán aquí cuando se carguen en el sistema.'}</span></div>}
    {!loading && !error && <div className="catalog-footer">
      <span role="status">{items.length} {items.length === 1 ? 'presentación' : 'presentaciones'}</span>
      {hasFilters && <button onClick={() => { setSearch(''); setActive(''); setPage(1) }}>Limpiar filtros</button>}
      {pages > 1 && <nav aria-label="Páginas del catálogo">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button>
        {page} de {pages}
        <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button>
      </nav>}
    </div>}
  </main>
}
