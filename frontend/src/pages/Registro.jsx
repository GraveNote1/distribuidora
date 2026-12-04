import { useState } from 'react'
import { ArrowRight } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL ?? '/api'
const nextPath = () => {
  const requested = new URLSearchParams(window.location.search).get('next')
  return requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/catalogo'
}
export default function Registro() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    const payload = { name: form.get('name'), email: form.get('email'), password: form.get('password'), phone: form.get('phone'), businessName: form.get('businessName'), address: { street: form.get('street'), city: form.get('city'), zone: form.get('zone') }, confirmAdult: form.get('confirmAdult') === 'on' }
    try {
      let response
      try {
        response = await fetch(`${API_URL}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      } catch {
        throw new Error('No pudimos conectar con el servidor. Iniciá la API en http://localhost:4000 y volvé a intentar.')
      }
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'No pudimos crear tu cuenta.')
      localStorage.setItem('token', data.token); setDone(true)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  if (done) return <main className="auth-page"><section className="auth-panel auth-card"><span className="eyebrow">CUENTA CREADA</span><h2>¡Bienvenido a <em>Norte!</em></h2><p>Ya podés ingresar al catálogo y consultar tus precios.</p><a className="button button-dark" href={nextPath()}>{nextPath() === '/checkout' ? 'Continuar con el pedido' : 'Ver catálogo'} <ArrowRight size={15} /></a></section></main>
  return <main className="auth-page"><section className="auth-panel auth-card"><span className="eyebrow">SUMÁ TU NEGOCIO</span><h2>Creá tu <em>cuenta.</em></h2><p>Registrate para acceder al catálogo y solicitar precios mayoristas.</p><form onSubmit={submit}><div className="form-grid"><label>Nombre y apellido<input name="name" required minLength="2" maxLength="80" autoComplete="name" /></label><label>Nombre del negocio<input name="businessName" maxLength="120" autoComplete="organization" /></label><label>Email<input name="email" type="email" required autoComplete="email" /></label><label>Teléfono<input name="phone" type="tel" required minLength="6" autoComplete="tel" /></label><label>Contraseña<input name="password" type="password" required minLength="8" maxLength="72" autoComplete="new-password" /></label><label>Dirección<input name="street" autoComplete="street-address" /></label><label>Ciudad<input name="city" /></label><label>Barrio o zona<input name="zone" /></label></div><label className="adult-check"><input name="confirmAdult" type="checkbox" required /> Confirmo que soy mayor de edad.</label>{error && <div className="auth-error">{error}</div>}<button className="button button-dark" disabled={busy}>{busy ? 'Creando cuenta…' : 'Crear cuenta'} <ArrowRight size={15} /></button></form><small>¿Ya tenés cuenta? <a href="/ingresar">Ingresá acá</a>.</small></section></main>
}
