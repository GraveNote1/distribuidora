import { useState } from 'react'
import { Download, FileSpreadsheet, LoaderCircle } from 'lucide-react'
import { downloadOrdersXlsx } from '../utils/ordersExcel.js'

const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(new Date(2020, index, 1)))

export default function ExportOrders({ loadOrders }) {
  const now = new Date()
  const [period, setPeriod] = useState('month')
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const years = Array.from({ length: 7 }, (_, index) => now.getFullYear() - index)

  async function exportFile() {
    setBusy(true); setMessage('')
    try {
      const orders = await loadOrders({ period, year, ...(period === 'month' ? { month } : {}) })
      if (!orders.length) { setMessage('No hay compras en ese período.'); return }
      const range = period === 'month' ? `${year}-${String(month).padStart(2, '0')}` : String(year)
      downloadOrdersXlsx(orders, `compras-${range}.xlsx`)
      setMessage(`${orders.length} compras exportadas.`)
    } catch (error) { setMessage(error.message || 'No se pudieron exportar las compras.') }
    finally { setBusy(false) }
  }

  return <section className="order-export" aria-label="Exportar compras a Excel"><div className="order-export-heading"><span><FileSpreadsheet size={17} /><b>Exportar compras</b></span><small>Archivo Excel · por mes o año</small></div><div className="order-export-controls"><label>Período<select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="month">Mensual</option><option value="year">Anual</option></select></label>{period === 'month' && <label>Mes<select value={month} onChange={(event) => setMonth(Number(event.target.value))}>{monthNames.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label>}<label>Año<select value={year} onChange={(event) => setYear(Number(event.target.value))}>{years.map((value) => <option value={value} key={value}>{value}</option>)}</select></label><button className="button button-outline" disabled={busy} onClick={exportFile}>{busy ? <LoaderCircle className="spin" size={15} /> : <Download size={15} />}{busy ? 'Preparando…' : 'Descargar Excel'}</button></div>{message && <small className="order-export-message" role="status">{message}</small>}</section>
}
