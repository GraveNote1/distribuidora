import { useState } from 'react'
import { Package } from 'lucide-react'
import beers from '../assets/productos/bultos-0.jpg'
import mixed from '../assets/productos/bultos-1.jpg'
import drinks from '../assets/productos/bultos-2.jpg'

// Cada lámina contiene dos filas de tres celdas, con la última vacía.
const sheets = [
  [beers, ['AND-1000', 'BRA-473', 'BUD-473', 'COR-710', 'HEI-473']],
  [mixed, ['QUI-1000', 'QUI-473', 'FER-750', 'CCO-2250', 'CCZ-2250']],
  [drinks, ['FAN-2250', 'SPR-2250', 'PEP-2000', 'ECO-2000', 'CIT-500']],
]
const bundles = new Map(sheets.flatMap(([url, codes]) =>
  codes.map((sku, index) => [sku, {
    url, x: index % 3, y: Math.floor(index / 3),
    size: url === beers || (url === mixed && index < 2) || sku === 'CIT-500' ? 12 : 6,
  }])
))

export default function ProductPhoto({ item, fallback = <Package size={24} aria-hidden="true" /> }) {
  const [failed, setFailed] = useState([])
  const bundle = bundles.get(item.sku?.trim().toUpperCase())
  const showBundle = bundle && bundle.size === item.packSize && !failed.includes(bundle.url)
  const src = showBundle ? bundle.url : item.image
  if (!src || failed.includes(src)) return fallback

  const photo = <img src={src} alt="" loading="lazy" decoding="async"
    style={showBundle ? { left: -100 * bundle.x + '%', top: -100 * bundle.y + '%' } : undefined}
    onError={() => setFailed(previous => [...previous, src])} />
  return showBundle
    ? <span className="bundle-photo" role="img" aria-label={'Imagen ilustrativa · ' + item.detail}>{photo}</span>
    : photo
}
