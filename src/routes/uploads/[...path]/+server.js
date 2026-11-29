const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080'

/** @type {import('./$types').RequestHandler} */
export async function fallback({ request, url, params }) {
	const targetUrl = `${BACKEND_URL}/uploads/${params.path}${url.search}`

	const headers = new Headers(request.headers)
	headers.delete('host')

	const fetchOptions = {
		method: request.method,
		headers,
		body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer()
	}

	const response = await fetch(targetUrl, fetchOptions)

	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers: response.headers
	})
}
