const API_URL = import.meta.env.VITE_API_URL ?? '/api'

export async function loginApi({ email, password }) {
  let response
  try {
    response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
  } catch {
    throw new Error('No pudimos conectar con el servidor. Iniciá la API en http://localhost:4000 y volvé a intentar.')
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.message || 'No pudimos iniciar sesión.')
  return body
}
