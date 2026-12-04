import { useEffect, useState } from 'react'
import { ArrowRight, KeyRound, UserRound } from 'lucide-react'
import { profileApi } from '../api/profile.js'

export default function MiCuenta() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    profileApi.get().then((data) => setProfile(data.user)).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])

  async function updateProfile(event) {
    event.preventDefault(); const data = new FormData(event.currentTarget)
    setSavingProfile(true); setError(''); setNotice('')
    const body = {
      name: data.get('name'), phone: data.get('phone'), businessName: data.get('businessName'),
      address: { street: data.get('street'), city: data.get('city'), zone: data.get('zone'), notes: data.get('notes') },
    }
    try {
      const result = await profileApi.update(body)
      setProfile(result.user); setNotice('Tu perfil se guardó correctamente.')
    } catch (e) { setError(e.message) } finally { setSavingProfile(false) }
  }

  async function updatePassword(event) {
    event.preventDefault(); const formElement = event.currentTarget; const data = new FormData(formElement)
    const newPassword = data.get('newPassword')
    if (newPassword !== data.get('confirmPassword')) { setError('La confirmación no coincide con la nueva contraseña.'); return }
    setSavingPassword(true); setError(''); setNotice('')
    try {
      await profileApi.changePassword({ currentPassword: data.get('currentPassword'), newPassword })
      formElement.reset(); setNotice('La contraseña se cambió correctamente.')
    } catch (e) { setError(e.message) } finally { setSavingPassword(false) }
  }

  if (loading) return <main className="auth-page"><section className="auth-panel auth-card"><p>Cargando tu perfil…</p></section></main>
  if (error && !profile) return <main className="auth-page"><section className="auth-panel auth-card"><span className="eyebrow">MI CUENTA</span><h2>Ingresá para ver <em>tu perfil.</em></h2><p>{error}</p><a className="button button-dark" href="/ingresar">Ingresar <ArrowRight size={15} /></a></section></main>

  return <main className="profile-page"><header className="profile-heading"><span className="eyebrow">TU CUENTA</span><h1>Perfil y <em>seguridad.</em></h1><p>Editá tus datos de contacto y mantené tu contraseña actualizada.</p></header>
    {error && <div className="admin-message error">{error}</div>}{notice && <div className="admin-message success">{notice}</div>}
    <div className="profile-grid"><section className="profile-card"><div className="profile-card-heading"><UserRound size={20} /><div><h2>Datos personales</h2><p>Tu email de acceso no se puede cambiar desde acá.</p></div></div><form className="profile-form" onSubmit={updateProfile}><label>Nombre y apellido<input name="name" required minLength="2" maxLength="80" defaultValue={profile.name || ''} /></label><label>Email<input value={profile.email || ''} readOnly /></label><label>Negocio<input name="businessName" maxLength="120" defaultValue={profile.businessName || ''} /></label><label>Teléfono<input name="phone" maxLength="30" defaultValue={profile.phone || ''} /></label><label>Dirección<input name="street" maxLength="120" defaultValue={profile.address?.street || ''} /></label><div className="profile-form-row"><label>Ciudad<input name="city" maxLength="80" defaultValue={profile.address?.city || ''} /></label><label>Barrio o zona<input name="zone" maxLength="80" defaultValue={profile.address?.zone || ''} /></label></div><label>Indicaciones para la entrega<input name="notes" maxLength="300" defaultValue={profile.address?.notes || ''} /></label><div className="profile-readonly"><span>Tipo de cliente</span><b>{profile.customerType === 'wholesale' ? 'Mayorista' : 'Minorista'}</b><small>Si necesitás cambiarlo, contactá a la distribuidora.</small></div><button className="button button-dark" disabled={savingProfile}>{savingProfile ? 'Guardando…' : 'Guardar cambios'} <ArrowRight size={15} /></button></form></section>
      <section className="profile-card password-card"><div className="profile-card-heading"><KeyRound size={20} /><div><h2>Cambiar contraseña</h2><p>Usá una contraseña de al menos 8 caracteres.</p></div></div><form className="profile-form" onSubmit={updatePassword}><label>Contraseña actual<input name="currentPassword" type="password" required autoComplete="current-password" /></label><label>Nueva contraseña<input name="newPassword" type="password" minLength="8" maxLength="72" required autoComplete="new-password" /></label><label>Confirmar nueva contraseña<input name="confirmPassword" type="password" minLength="8" maxLength="72" required autoComplete="new-password" /></label><button className="button button-dark" disabled={savingPassword}>{savingPassword ? 'Actualizando…' : 'Cambiar contraseña'} <ArrowRight size={15} /></button></form><p className="profile-security-note">Te pediremos tu contraseña actual para confirmar el cambio.</p></section></div>
  </main>
}
