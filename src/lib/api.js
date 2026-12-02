const BASE_URL = ''

async function request(endpoint, options = {}) {
	const config = {
		headers: {
			'Content-Type': 'application/json',
			...options.headers
		},
		credentials: 'include',
		...options
	}

	const response = await fetch(`${BASE_URL}${endpoint}`, config)
	const data = await response.json().catch(() => ({}))

	if (!response.ok) {
		const message = data.error || `Request failed with status ${response.status}`
		const err = new Error(message)
		err.status = response.status
		throw err
	}

	return data
}

// Authentication API
export const authApi = {
	login: (email, password) =>
		request('/api/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password })
		}),

	register: (email, password) =>
		request('/api/auth/register', {
			method: 'POST',
			body: JSON.stringify({ email, password })
		}),

	logout: () =>
		request('/api/auth/logout', {
			method: 'POST'
		}),

	getMe: () => request('/api/auth/me')
}

// Accounts API
export const accountsApi = {
	list: () => request('/api/v1/accounts'),
	updateSlots: (id, slots) =>
		request(`/api/v1/accounts/${id}/slots`, {
			method: 'PUT',
			body: JSON.stringify({ slots })
		}),
	disconnect: (id) =>
		request(`/api/v1/accounts/${id}`, {
			method: 'DELETE'
		})
}

// Caption Rules API
export const rulesApi = {
	list: () => request('/api/v1/rules'),
	create: (data) =>
		request('/api/v1/rules', {
			method: 'POST',
			body: JSON.stringify(data)
		}),
	update: (id, data) =>
		request(`/api/v1/rules/${id}`, {
			method: 'PUT',
			body: JSON.stringify(data)
		}),
	delete: (id) =>
		request(`/api/v1/rules/${id}`, {
			method: 'DELETE'
		})
}

// Scheduled Posts / Queue API
export const postsApi = {
	list: (status = '') => {
		const query = status ? `?status=${encodeURIComponent(status)}` : ''
		return request(`/api/v1/posts${query}`)
	},
	create: (data) =>
		request('/api/v1/posts', {
			method: 'POST',
			body: JSON.stringify(data)
		}),
	update: (id, data) =>
		request(`/api/v1/posts/${id}`, {
			method: 'PUT',
			body: JSON.stringify(data)
		}),
	delete: (id) =>
		request(`/api/v1/posts/${id}`, {
			method: 'DELETE'
		}),
	nextSlots: (accountId = '', count = 1) => {
		const params = new URLSearchParams()
		if (accountId) params.set('account_id', accountId)
		if (count) params.set('count', count.toString())
		const qs = params.toString() ? `?${params.toString()}` : ''
		return request(`/api/v1/posts/next-slots${qs}`)
	},
	bulkSchedule: (data) =>
		request('/api/v1/posts/bulk-schedule', {
			method: 'POST',
			body: JSON.stringify(data)
		}),
	syncInsights: (id) =>
		request(`/api/v1/posts/${id}/insights/sync`, {
			method: 'POST'
		})
}

// AI Engine API
export const aiApi = {
	generateCPNT: (data) =>
		request('/api/v1/ai/generate', {
			method: 'POST',
			body: JSON.stringify(data)
		}),
	regeneratePost: (data) =>
		request('/api/v1/ai/regenerate-post', {
			method: 'POST',
			body: JSON.stringify(data)
		}),
	generateImage: (data) =>
		request('/api/v1/ai/generate-image', {
			method: 'POST',
			body: JSON.stringify(data)
		}),
	generateHooks: (data) =>
		request('/api/v1/ai/hooks', {
			method: 'POST',
			body: JSON.stringify(data)
		})
}

// Viral Trends API
export const trendsApi = {
	list: (category = '', query = '', options = {}) => {
		const params = new URLSearchParams()
		if (category) params.set('category', category)
		if (query) params.set('q', query)
		if (options.refresh) params.set('refresh', 'true')
		if (Array.isArray(options.exclude) && options.exclude.length > 0) {
			params.set('exclude', options.exclude.slice(0, 12).join('||'))
		}
		const qs = params.toString() ? `?${params.toString()}` : ''
		return request(`/api/v1/trends${qs}`)
	},
	listFavorites: () => request('/api/v1/trends/favorites'),
	addFavorite: (trend) =>
		request('/api/v1/trends/favorites', {
			method: 'POST',
			body: JSON.stringify({
				category: trend.category || 'all',
				topic: trend.topic,
				viral_angle: trend.viral_angle || '',
				suggested_product: trend.suggested_product || '',
				hook_example: trend.hook_example || '',
				tag: trend.tag || '',
				badge: trend.badge || 'TREND'
			})
		}),
	removeFavorite: (id) =>
		request(`/api/v1/trends/favorites/${id}`, {
			method: 'DELETE'
		})
}

// Shopee Metadata API
export const shopeeApi = {
	extract: (url) =>
		request('/api/v1/shopee/extract', {
			method: 'POST',
			body: JSON.stringify({ url })
		})
}

// Media Upload & Cleanup API
export const mediaApi = {
	upload: async (file) => {
		const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null
		const formData = new FormData()
		formData.append('image', file)

		const headers = {}
		if (token) {
			headers['Authorization'] = `Bearer ${token}`
		}

		const res = await fetch('/api/v1/media/upload', {
			method: 'POST',
			headers,
			credentials: 'include',
			body: formData
		})

		const data = await res.json().catch(() => ({}))
		if (!res.ok) {
			const err = new Error(data.error || 'Gagal mengunggah file gambar')
			err.status = res.status
			throw err
		}
		return data
	},
	delete: (url) => {
		if (!url) return Promise.resolve()
		const qs = `?url=${encodeURIComponent(url)}`
		return request(`/api/v1/media${qs}`, {
			method: 'DELETE'
		})
	}
}
