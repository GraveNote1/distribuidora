import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { loginApi } from '../api/auth.js'
const nextPath = () => {
  const requested = new URLSearchParams(window.location.search).get('next')
  return requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/catalogo'
}
export default function Ingresar() {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  async function submit(event) { event.preventDefault(); setBusy(true); setError(''); const form = new FormData(event.currentTarget); try { const result = await loginApi({ email: form.get('email'), password: form.get('password') }); localStorage.setItem('token', result.token); window.location.assign(nextPath()) } catch (e) { setError(e.message) } finally { setBusy(false) } }
  return <main className="auth-page"><section className="auth-panel auth-card"><span className="eyebrow">BIENVENIDO A NORTE</span><h2>Ingresá a tu <em>cuenta.</em></h2><p>Accedé a tus precios y armá el pedido para tu negocio.</p><form onSubmit={submit}><label>Email<input name="email" type="email" autoComplete="email" required /></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>{error && <div className="auth-error">{error}</div>}<button className="button button-dark" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'} <ArrowRight size={15} /></button></form><small>¿Todavía no tenés cuenta? <a href="/registro">Registrate acá</a>.</small></section></main>
}
