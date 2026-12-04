const API_URL = import.meta.env.VITE_API_URL ?? '/api'

async function request(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const response = await fetch(`${API_URL}/profile${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'No pudimos completar la operación.')
  return data
}

export const profileApi = {
  get: () => request('/'),
  update: (body) => request('/', { method: 'PATCH', body }),
  changePassword: (body) => request('/password', { method: 'PATCH', body }),
}
