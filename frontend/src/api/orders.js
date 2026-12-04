const API_URL = import.meta.env.VITE_API_URL ?? '/api'

async function request(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('No pudimos conectar con el servidor. Iniciá la API en http://localhost:4000 y volvé a intentar.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'No pudimos procesar el pedido.')
  return data
}

export const ordersApi = {
  create: (body) => request('/orders', { method: 'POST', body }),
  get: (id) => request(`/orders/${encodeURIComponent(id)}`),
  mine: () => request('/orders/me'),
  export: (query) => request(`/orders/export?${new URLSearchParams(query)}`),
  archive: (id) => request(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  archiveClosed: () => request('/orders/cleanup', { method: 'DELETE' }),
}
