export default function RequiereSesion({ children }) {
  if (localStorage.getItem('token')) return children
  const returnTo = `${window.location.pathname}${window.location.search}`
  const next = encodeURIComponent(returnTo)
  const isCheckout = window.location.pathname === '/checkout'
  return <main className="auth-page"><section className="auth-panel auth-card"><span className="eyebrow">TU CUENTA</span><h2>{isCheckout ? <>Continuá con tu <em>pedido.</em></> : <>Ingresá para <em>continuar.</em></>}</h2><p>{isCheckout ? 'Ingresá o creá tu cuenta para confirmar la entrega y elegir cómo pagar.' : 'Necesitás una cuenta para consultar tus pedidos.'}</p><a className="button button-dark" href={`/ingresar?next=${next}`}>Ingresar</a><small>¿No tenés cuenta? <a href={`/registro?next=${next}`}>Registrate acá</a>.</small></section></main>
}
