import { useEffect, useState } from 'react'
import { ArrowRight, LayoutDashboard, LoaderCircle, Package, Users, Boxes, ClipboardList } from 'lucide-react'
const API_URL = import.meta.env.VITE_API_URL ?? '/api'

const links = [
  ['/admin', 'Resumen', LayoutDashboard],
  ['/admin/productos', 'Productos', Package],
  ['/admin/stock', 'Stock', Boxes],
  ['/admin/clientes', 'Clientes', Users],
  ['/admin/pedidos', 'Pedidos', ClipboardList],
]

export default function AdminPage({ children }) {
  const [status, setStatus] = useState('checking')
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { setStatus('guest'); return }
    fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error()
        setStatus(data.user?.role === 'admin' ? 'admin' : 'customer')
      })
      .catch(() => setStatus('guest'))
  }, [])

  if (status === 'checking') return <main className="auth-page"><section className="auth-panel auth-card"><LoaderCircle className="loading-icon" /><p>Verificando acceso…</p></section></main>
  if (status !== 'admin') return <main className="auth-page"><section className="auth-panel auth-card"><span className="eyebrow">ACCESO RESTRINGIDO</span><h2>Solo para <em>administradores.</em></h2><p>Ingresá con una cuenta con permisos de administración para continuar.</p><a className="button button-dark" href="/ingresar">Ingresar <ArrowRight size={15} /></a></section></main>

  return <main className="admin-layout"><aside className="admin-sidebar"><span className="eyebrow">PANEL DE CONTROL</span><h2>Administración</h2><nav>{links.map(([href, label, Icon]) => <a key={href} className={window.location.pathname === href || (href === '/admin/clientes' && window.location.pathname.startsWith('/admin/clientes/')) || (href === '/admin/pedidos' && window.location.pathname.startsWith('/admin/pedidos/')) ? 'selected' : ''} href={href}><Icon size={16} />{label}<ArrowRight size={13} /></a>)}</nav><a className="store-link" href="/">← Volver a la tienda</a></aside><section className="admin-content">{children}</section></main>
}
