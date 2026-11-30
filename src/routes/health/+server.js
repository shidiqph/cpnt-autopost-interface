const BACKEND_URL = (process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/$/, '')

/** @type {import('./$types').RequestHandler} */
export async function GET() {
	let backendStatus = 'unknown'
	let dbStatus = 'unknown'

	try {
		const res = await fetch(`${BACKEND_URL}/api/health`, {
			headers: { 'Accept': 'application/json' },
			signal: AbortSignal.timeout(4000)
		})
		if (res.ok) {
			const data = await res.json()
			backendStatus = data.status || 'healthy'
			dbStatus = data.database || 'connected'
		} else {
			backendStatus = `degraded (${res.status})`
		}
	} catch (err) {
		backendStatus = `unreachable: ${err.message}`
	}

	const isHealthy = backendStatus === 'healthy' || backendStatus === 'ok'

	return new Response(
		JSON.stringify({
			status: isHealthy ? 'healthy' : 'degraded',
			frontend: 'ok',
			backend: backendStatus,
			database: dbStatus,
			timestamp: new Date().toISOString()
		}),
		{
			status: isHealthy ? 200 : 503,
			headers: { 'Content-Type': 'application/json' }
		}
	)
}
