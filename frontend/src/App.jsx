import { Layout } from './components/Layout.jsx'
import Negocios from './pages/Negocios.jsx'
import Entregas from './pages/Entregas.jsx'
import Home from './pages/Home.jsx'
import Catalogo from './pages/Catalogo.jsx'
import Carrito from './pages/Carrito.jsx'
import Checkout from './pages/Checkout.jsx'
import MisPedidos from './pages/MisPedidos.jsx'
import Registro from './pages/Registro.jsx'
import Ingresar from './pages/Ingresar.jsx'
import MiCuenta from './pages/MiCuenta.jsx'
import RequiereSesion from './pages/RequiereSesion.jsx'
import Productos from './pages/admin/Productos.jsx'
import Pedidos from './pages/admin/Pedidos.jsx'
import Stock from './pages/admin/Stock.jsx'
import Clientes from './pages/admin/Clientes.jsx'
import InicioAdmin from './pages/admin/InicioAdmin.jsx'
import AdminPage from './pages/admin/AdminPage.jsx'
import PerfilCliente from './pages/admin/PerfilCliente.jsx'
import PerfilPedido from './pages/admin/PerfilPedido.jsx'

const pages = {
  '/': Home,
  '/para-tu-negocio': Negocios,
  '/entregas': Entregas,
  '/catalogo': Catalogo,
  '/carrito': Carrito,
  '/checkout': () => <RequiereSesion><Checkout /></RequiereSesion>,
  '/mis-pedidos': () => <RequiereSesion><MisPedidos /></RequiereSesion>,
  '/registro': Registro,
  '/ingresar': Ingresar,
  '/mi-cuenta': () => <RequiereSesion><MiCuenta /></RequiereSesion>,
  '/admin': InicioAdmin,
  '/admin/productos': Productos,
  '/admin/pedidos': Pedidos,
  '/admin/stock': Stock,
  '/admin/clientes': Clientes,
}

export default function App() {
  const path = window.location.pathname
  const customerMatch = path.match(/^\/admin\/clientes\/([a-f\d]{24})$/i)
  const orderMatch = path.match(/^\/admin\/pedidos\/([a-f\d]{24})$/i)
  const Page = customerMatch ? PerfilCliente : orderMatch ? PerfilPedido : (pages[path] ?? NotFound)
  const isAdminPage = path.startsWith('/admin')
  return <Layout>{isAdminPage ? <AdminPage><Page customerId={customerMatch?.[1]} orderId={orderMatch?.[1]} /></AdminPage> : <Page />}</Layout>
}

function NotFound() {
  return <main className="auth-page"><section className="auth-panel auth-card"><span className="eyebrow">404</span><h2>No encontramos <em>esa página.</em></h2><a className="button button-dark" href="/">Volver al inicio</a></section></main>
}
