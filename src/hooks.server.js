import { redirect } from '@sveltejs/kit'

const BACKEND_URL = (process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/$/, '')

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	const path = event.url.pathname

	// Never intercept API routes, health check, or uploaded assets
	if (path.startsWith('/api') || path.startsWith('/uploads') || path === '/health') {
		return await resolve(event)
	}

	const token = event.cookies.get('threads_auth_token')

	// Verify session with Go backend if token exists
	let user = null
	if (token) {
		try {
			const res = await fetch(`${BACKEND_URL}/api/auth/me`, {
				headers: {
					Cookie: `threads_auth_token=${token}`
				}
			})
			if (res.ok) {
				user = await res.json()
			}
		} catch (err) {
			console.error('Session validation error:', err)
		}
	}

	event.locals.user = user

	const isPublicRoute = path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/privacy') || path.startsWith('/terms') || path === '/health'
	const isAuthRoute = path.startsWith('/login') || path.startsWith('/register')

	// Redirect unauthenticated user away from protected routes
	if (!user && !isPublicRoute && path !== '/') {
		throw redirect(303, '/login')
	}

	// Redirect root to composer if authenticated, else login
	if (path === '/') {
		if (user) {
			throw redirect(303, '/composer')
		} else {
			throw redirect(303, '/login')
		}
	}

	// Redirect authenticated user away from login/register to composer
	if (user && isAuthRoute) {
		throw redirect(303, '/composer')
	}

	return await resolve(event)
}
