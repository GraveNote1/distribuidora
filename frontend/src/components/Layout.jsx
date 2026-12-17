import { useEffect, useState } from 'react'
import { ArrowRight, ShoppingBag, Menu, X } from 'lucide-react'
import { readCart, writeCart } from '../cart.js'

function Brand() {
  return <a className="brand" href="/" aria-label="Norte, inicio"><span className="brand-mark"><span /><span /><span /></span><span className="brand-name">NORTE<span>distribuidora</span></span></a>
}

export function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [count, setCount] = useState(() => readCart().reduce((sum, item) => sum + item.quantity, 0))
  useEffect(() => {
    const update = () => setCount(readCart().reduce((sum, item) => sum + item.quantity, 0))
    window.addEventListener('norte-cart-updated', update)
    return () => window.removeEventListener('norte-cart-updated', update)
  }, [])
  const signedIn = Boolean(localStorage.getItem('token'))
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { setIsAdmin(false); return }
    fetch(`${import.meta.env.VITE_API_URL ?? '/api'}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => setIsAdmin(data?.user?.role === 'admin'))
      .catch(() => setIsAdmin(false))
  }, [signedIn])
  return <div className="site-shell">
    <div className="announcement"><span>ENTREGAS EN EL DÍA</span><i /> Pedidos antes de las 12 h en Córdoba capital <a href="/entregas">Conocé más <ArrowRight size={13} /></a></div>
    <header className="header">
      <button className="mobile-menu icon-button" aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <Brand />
      <nav id="site-navigation" className={menuOpen ? 'main-nav open' : 'main-nav'}><a href="/catalogo">Catálogo</a><a href="/para-tu-negocio" aria-current={window.location.pathname === '/para-tu-negocio' ? 'page' : undefined}>Para tu negocio</a><a href="/entregas" aria-current={window.location.pathname === '/entregas' ? 'page' : undefined}>Entregas</a>{signedIn && <><a href="/mis-pedidos">Mis pedidos</a><a href="/mi-cuenta">Mi perfil</a></>}{isAdmin && <a className="admin-nav-link" href="/admin">Administración</a>}{!signedIn && <a className="mobile-register" href="/registro">Registrate</a>}</nav>
      <div className="header-actions">{signedIn ? <button className="account-link account-button" onClick={() => { localStorage.removeItem('token'); writeCart([]); window.location.assign('/') }}>Salir <ArrowRight size={14} /></button> : <><a className="register-link" href="/registro">Registrate</a><a className="account-link" href="/ingresar">Ingresar <ArrowRight size={14} /></a></>}<a className="cart-button" href="/carrito" aria-label={`Mi pedido, ${count} ${count === 1 ? 'bulto' : 'bultos'}`}><ShoppingBag size={17} /><span>Mi pedido</span><b>{count}</b></a></div>
    </header>
    {children}
    <footer className="footer"><Brand /><span className="footer-copy">Abasteciendo negocios y encontrándonos en el camino. Córdoba, Argentina.</span><div className="footer-links"><a href="/catalogo">Catálogo</a><a href="/para-tu-negocio">Para tu negocio</a><a href="/entregas">Entregas</a><a href="/entregas#consulta">Contacto</a></div><span className="copyright">© 2026 NORTE</span></footer>
  </div>
}
