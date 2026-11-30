const BACKEND_URL = (process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/$/, '')

/** @type {import('./$types').RequestHandler} */
export async function fallback({ request, url, params }) {
	const targetUrl = `${BACKEND_URL}/api/${params.path}${url.search}`

	const headers = new Headers(request.headers)
	headers.delete('host')

	const fetchOptions = {
		method: request.method,
		headers,
		body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
		redirect: 'manual' // Do not follow redirects on the server; let browser handle OAuth redirects
	}

	try {
		const response = await fetch(targetUrl, fetchOptions)

		const respHeaders = new Headers(response.headers)
		// Delete hop-by-hop and encoding headers so browser does not throw ERR_CONTENT_DECODING_FAILED
		respHeaders.delete('content-encoding')
		respHeaders.delete('content-length')
		respHeaders.delete('transfer-encoding')

		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers: respHeaders
		})
	} catch (err) {
		console.error('API proxy error to', targetUrl, err)
		return new Response(JSON.stringify({ error: 'Backend unreachable: ' + err.message }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' }
		})
	}
}
