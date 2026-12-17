const API_URL = import.meta.env.VITE_API_URL ?? '/api'

async function request(path, { token, signal } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.message || 'No pudimos conectar con el servidor.')
  return body
}

export const catalogApi = {
  categories: (options) => request('/categories', options),
  products: ({ category, search, page, token, signal } = {}) => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (page > 1) params.set('page', page)
    if (search) params.set('search', search)
    const query = params.size ? `?${params}` : ''
    return request(`/products${query}`, { token, signal })
  },
}
