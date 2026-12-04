import { useEffect, useState } from 'react'
import { ArrowLeft, Building2, CalendarDays, MapPin, Phone, Save, UserRound } from 'lucide-react'
import { adminRequest } from '../../api/admin.js'

export default function PerfilCliente({ customerId }) {
  const [customer, setCustomer] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    setError('')
    adminRequest(`/admin/customers/${customerId}`).then((data) => setCustomer(data.customer)).catch((e) => setError(e.message))
  }, [customerId, reload])

  async function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true); setError(''); setNotice('')
    const body = {
      name: form.get('name'), phone: form.get('phone'), businessName: form.get('businessName'),
      customerType: form.get('customerType'), isActive: form.get('isActive') === 'true',
      adminNotes: form.get('adminNotes'),
      address: { street: form.get('street'), city: form.get('city'), zone: form.get('zone'), notes: form.get('addressNotes') },
    }
    try {
      const result = await adminRequest(`/admin/customers/${customerId}`, { method: 'PATCH', body })
      setCustomer(result.customer); setNotice('El perfil se guardó correctamente.')
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (error && !customer) return <div className="admin-screen"><a className="back-link" href="/admin/clientes"><ArrowLeft size={16} /> Volver a clientes</a><div className="admin-message error">{error}</div></div>
  if (!customer) return <div className="admin-screen"><p className="profile-loading">Cargando perfil del cliente…</p></div>
  const address = customer.address || {}
  return <div className="admin-screen"><a className="back-link" href="/admin/clientes"><ArrowLeft size={16} /> Volver a clientes</a>
    <header className="customer-profile-heading"><div className="customer-avatar"><UserRound size={27} /></div><div><span className="eyebrow">PERFIL DE CLIENTE</span><h1>{customer.name}</h1><p>{customer.email}</p></div><span className={customer.isActive ? 'status-pill active' : 'status-pill inactive'}>{customer.isActive ? 'Cuenta activa' : 'Cuenta inactiva'}</span></header>
    {error && <div className="admin-message error">{error}</div>}{notice && <div className="admin-message success">{notice}</div>}
    <div className="customer-profile-grid"><section className="admin-panel"><div className="admin-panel-heading"><Building2 size={18} /><div><h2>Datos del cliente</h2><p>Información de contacto y entrega.</p></div></div><form className="customer-profile-form" onSubmit={save}><label>Nombre y apellido<input name="name" defaultValue={customer.name || ''} required minLength="2" maxLength="80" /></label><label>Email<input value={customer.email || ''} readOnly /></label><label>Negocio o razón social<input name="businessName" defaultValue={customer.businessName || ''} maxLength="120" /></label><label>Teléfono<input name="phone" defaultValue={customer.phone || ''} maxLength="30" /></label><div className="customer-profile-subhead"><MapPin size={16} /><b>Dirección de entrega</b></div><label className="profile-wide">Calle y altura<input name="street" defaultValue={address.street || ''} maxLength="120" /></label><label>Ciudad<input name="city" defaultValue={address.city || ''} maxLength="80" /></label><label>Barrio o zona<input name="zone" defaultValue={address.zone || ''} maxLength="80" /></label><label className="profile-wide">Indicaciones<input name="addressNotes" defaultValue={address.notes || ''} maxLength="300" /></label><div className="customer-profile-subhead"><UserRound size={16} /><b>Gestión de cuenta</b></div><label>Tipo de cliente<select name="customerType" defaultValue={customer.customerType}><option value="retail">Minorista</option><option value="wholesale">Mayorista</option></select></label><label>Estado de cuenta<select name="isActive" defaultValue={String(customer.isActive)}><option value="true">Activa</option><option value="false">Inactiva</option></select></label><label className="profile-wide">Notas internas<textarea name="adminNotes" rows="4" maxLength="1000" defaultValue={customer.adminNotes || ''} placeholder="Notas visibles solo para administración" /></label><button className="button button-dark profile-wide" disabled={busy}>{busy ? 'Guardando…' : 'Guardar perfil'} <Save size={16} /></button></form></section>
      <aside className="customer-side-column"><section className="admin-panel customer-facts"><h2>Resumen</h2><div><Phone size={15} /><span><small>Teléfono</small><b>{customer.phone || 'Sin teléfono'}</b></span></div><div><Building2 size={15} /><span><small>Negocio</small><b>{customer.businessName || 'Sin especificar'}</b></span></div><div><MapPin size={15} /><span><small>Dirección</small><b>{[address.street, address.city, address.zone].filter(Boolean).join(', ') || 'Sin dirección registrada'}</b></span></div><div><CalendarDays size={15} /><span><small>Cliente desde</small><b>{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString('es-AR') : '—'}</b></span></div><div><CalendarDays size={15} /><span><small>Último acceso</small><b>{customer.lastLoginAt ? new Date(customer.lastLoginAt).toLocaleString('es-AR') : 'Nunca'}</b></span></div></section><section className="admin-panel customer-orders-note"><span className="eyebrow">ACTIVIDAD</span><h2>Historial de pedidos</h2><p>El historial va a mostrarse aquí cuando se implemente el módulo de pedidos.</p></section></aside></div>
  </div>
}
