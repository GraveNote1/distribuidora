import { ArrowRight, Boxes, ClipboardList, Package, Users } from 'lucide-react'
const cards = [
  ['/admin/productos', 'Productos y categorías', 'Crear y mantener el catálogo, las presentaciones y sus precios.', Package],
  ['/admin/stock', 'Control de stock', 'Ajustar existencias y consultar los movimientos auditados.', Boxes],
  ['/admin/clientes', 'Clientes', 'Buscar cuentas y gestionar su estado y tipo de precio.', Users],
  ['/admin/pedidos', 'Pedidos activos', 'Consultar pedidos, su estado, el pago y la ficha imprimible.', ClipboardList],
]
export default function InicioAdmin() {
  return <><div className="admin-title"><div><span className="eyebrow">NORTE · OPERACIONES</span><h1>Panel de <em>control.</em></h1><p>Administrá el catálogo, los pedidos y las cuentas de tus clientes.</p></div></div><div className="admin-cards">{cards.map(([href, title, description, Icon]) => <a className="admin-card" href={href} key={href}><Icon size={20} /><b>{title}</b><span>{description}</span><ArrowRight size={16} /></a>)}</div></>
}
