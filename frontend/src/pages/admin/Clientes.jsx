import { useEffect, useState } from 'react'
import { Search, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { adminRequest } from '../../api/admin.js'

export default function Clientes() {
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [active, setActive] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ items: [], total: 0, pages: 1 })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reload, setReload] = useState(0)
  const [busyId, setBusyId] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ page: String(page), limit: '20', sort: 'newest' })
      if (search.trim()) query.set('search', search.trim())
      if (type) query.set('customerType', type)
      if (active) query.set('isActive', active)
      adminRequest(`/admin/customers?${query}`).then(setResult).catch((e) => setError(e.message))
    }, search ? 250 : 0)
    return () => clearTimeout(timer)
  }, [search, type, active, page, reload])

  async function update(customer, changes) {
    setBusyId(customer._id); setError(''); setNotice('')
    try {
      await adminRequest(`/admin/customers/${customer._id}`, { method: 'PATCH', body: changes })
      setNotice(`Se actualizó ${customer.name}.`); setReload((n) => n + 1)
    } catch (e) { setError(e.message) }
    finally { setBusyId('') }
  }

  return <div className="admin-screen"><header className="admin-title"><div><span className="eyebrow">CUENTAS</span><h1>Clientes.</h1><p>Buscá cuentas y gestioná su estado y tipo de precio.</p></div><button className="admin-refresh" onClick={() => setReload((n) => n + 1)}><RefreshCw size={15} /> Actualizar</button></header>
    {error && <div className="admin-message error">{error}</div>}{notice && <div className="admin-message success">{notice}</div>}
    <section className="admin-panel"><div className="customer-filters"><label className="search-box"><Search size={16} /><input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value) }} placeholder="Nombre, email, negocio o teléfono" /></label><select value={type} onChange={(e) => { setPage(1); setType(e.target.value) }}><option value="">Todos los tipos</option><option value="retail">Minorista</option><option value="wholesale">Mayorista</option></select><select value={active} onChange={(e) => { setPage(1); setActive(e.target.value) }}><option value="">Cualquier estado</option><option value="true">Activos</option><option value="false">Inactivos</option></select></div>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cliente</th><th>Negocio</th><th>Tipo de precio</th><th>Estado</th><th>Último acceso</th></tr></thead><tbody>{result.items.map((customer) => <tr key={customer._id}><td><a className="customer-name-link" href={`/admin/clientes/${customer._id}`}><b>{customer.name}</b></a><small>{customer.email}</small><small>{customer.phone || 'Sin teléfono'}</small></td><td>{customer.businessName || '—'}<small>{[customer.address?.city, customer.address?.zone].filter(Boolean).join(' · ')}</small></td><td><select disabled={busyId === customer._id} value={customer.customerType} onChange={(e) => update(customer, { customerType: e.target.value })}><option value="retail">Minorista</option><option value="wholesale">Mayorista</option></select></td><td><button className={customer.isActive ? 'status-pill active' : 'status-pill inactive'} disabled={busyId === customer._id} onClick={() => update(customer, { isActive: !customer.isActive })}>{customer.isActive ? 'Activo' : 'Inactivo'}</button></td><td>{customer.lastLoginAt ? new Date(customer.lastLoginAt).toLocaleDateString('es-AR') : 'Nunca'}</td></tr>)}{!result.items.length && <tr><td colSpan="5" className="table-empty">No hay clientes para mostrar.</td></tr>}</tbody></table></div>
      <div className="admin-pagination"><span>{result.total} clientes · Página {result.page} de {result.pages}</span><div><button disabled={page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))}><ChevronLeft size={16} /> Anterior</button><button disabled={page >= result.pages} onClick={() => setPage((n) => n + 1)}>Siguiente <ChevronRight size={16} /></button></div></div>
    </section>
  </div>
}
