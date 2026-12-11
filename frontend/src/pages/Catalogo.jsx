import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, LoaderCircle, Plus, Search } from 'lucide-react'
import { catalogApi } from '../api/catalog.js'
import { readCart, writeCart } from '../cart.js'

const looks = { cervezas: ['sand', '🍺'], gaseosas: ['rose', '🥤'], agua: ['mint', '💧'], alcohol: ['olive', '🍾'], energizantes: ['rose', '⚡'], jugos: ['mint', '🧃'] }
const money = (value) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value || 0)

export default function Catalogo() {
  const [active, setActive] = useState('Todos')
  const [search, setSearch] = useState('')
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [pricesVisible, setPricesVisible] = useState(Boolean(localStorage.getItem('token')))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [cart, setCart] = useState(readCart)
  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true); setError('')
      try {
        const [catData, productData] = await Promise.all([
          catalogApi.categories({ signal: controller.signal }),
          catalogApi.products({ category: categories.find((item) => item.name === active)?.slug, search: search.trim(), token: localStorage.getItem('token'), signal: controller.signal }),
        ])
        setCategories(catData.categories || []); setProducts(productData.products || []); setPricesVisible(Boolean(productData.pricesVisible))
      } catch (e) { if (e.name !== 'AbortError') setError(e.message) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }, search ? 250 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [active, search, retry])
  const items = useMemo(() => products.flatMap((p) => p.variants.map((v) => ({ ...p, ...v, productId: p.id, id: v.id, detail: v.label, ...(looks[p.categorySlug] ? { color: looks[p.categorySlug][0], art: looks[p.categorySlug][1] } : { color: 'cream', art: '📦' }) }))), [products])
  const hasFilters = active !== 'Todos' || Boolean(search.trim())
  function add(item) {
    const next = [...cart]
    const found = next.find((line) => line.id === item.id)
    if (found) found.quantity += 1
    else next.push({ ...item, quantity: 1 })
    setCart(next); writeCart(next)
  }
  return <main className="catalog-section" id="catalogo"><div className="section-heading"><div><div className="eyebrow">EL CATÁLOGO</div><h2>Lo que necesitás.<br /><em>Sin vueltas.</em></h2></div><p>Una selección pensada para que nunca te falte lo que más vendés.</p></div>
    <div className="catalog-tools"><div className="category-tabs">{['Todos', ...categories.map((c) => c.name)].map((name) => <button key={name} className={active === name ? 'category-tab active' : 'category-tab'} onClick={() => setActive(name)}>{name}</button>)}</div><label className="search-box"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar productos..." /><span>⌘ K</span></label></div>
    {error && <div className="api-alert"><span>{error}</span><button onClick={() => setRetry((n) => n + 1)}>Reintentar</button></div>}
    {loading && <div className="catalog-loading"><LoaderCircle size={22} /><span>Conectando con el catálogo...</span></div>}
    {!loading && !error && <div className="product-grid">{items.map((p, i) => <article className="product-card" key={p.id} style={{ '--delay': `${i * 55}ms` }}><div className={`product-image ${p.color}`}><span className="product-brand">{p.brand}</span><span className="product-art">{p.image ? <img src={p.image} alt="" /> : p.art}</span><span className="pack-label">{p.available} disponibles</span><button className="add-button" aria-label={`Agregar ${p.name}`} disabled={!pricesVisible || p.available < 1} onClick={() => add(p)}><Plus size={17} /></button></div><div className="product-info"><div><h3>{p.name}</h3><p>{p.detail}</p></div><div className="product-price">{pricesVisible ? <strong>{money(p.price)}</strong> : <a href="/ingresar">Ingresá para ver precio</a>}</div></div></article>)}</div>}
    {!loading && !error && items.length === 0 && <div className="empty-state"><Search size={23} /><b>{hasFilters ? 'No encontramos productos' : 'Estamos preparando el catálogo'}</b><span>{hasFilters ? 'Probá con otro nombre o categoría.' : 'Los productos aparecerán aquí cuando se carguen en el sistema.'}</span></div>}
    <div className="catalog-footer"><span>{loading ? 'Actualizando catálogo…' : `Mostrando ${items.length} presentaciones`}</span><span className={error ? 'api-status offline' : 'api-status'}><i /> {error ? 'Sin conexión' : 'Conectado al catálogo'}</span></div>
  </main>
}
