<script>
	import { page } from '$app/stores'
	import { authApi } from '$lib/api.js'
	import { onMount } from 'svelte'

	let isDark = false

	onMount(() => {
		isDark = document.documentElement.classList.contains('dark') ||
			(!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
		updateTheme()
	})

	function toggleTheme() {
		isDark = !isDark
		updateTheme()
	}

	function updateTheme() {
		if (isDark) {
			document.documentElement.classList.add('dark')
			localStorage.setItem('theme', 'dark')
		} else {
			document.documentElement.classList.remove('dark')
			localStorage.setItem('theme', 'light')
		}
	}

	async function handleLogout() {
		try {
			await authApi.logout()
			window.location.href = '/login'
		} catch (err) {
			console.error('Logout failed:', err)
			window.location.href = '/login'
		}
	}

	const navItems = [
		{
			label: 'Composer',
			href: '/composer',
			pathPattern: /^\/composer/
		},
		{
			label: 'Trending',
			href: '/trends',
			pathPattern: /^\/trends/
		},
		{
			label: 'Queue',
			href: '/queue',
			pathPattern: /^\/queue/
		},
		{
			label: 'Rules',
			href: '/rules',
			pathPattern: /^\/rules/
		},
		{
			label: 'Accounts',
			href: '/accounts',
			pathPattern: /^\/accounts/
		}
	]
</script>

<!-- Desktop Sidebar (Left Rail) -->
<aside class="hidden md:flex flex-col justify-between w-[220px] h-screen sticky top-0 bg-bg-primary border-r border-hairline py-6 px-4 select-none shrink-0">
	<div class="flex flex-col gap-8">
		<!-- Brand Logo / Threads Mark -->
		<div class="flex items-center gap-3 px-3">
			<svg class="w-7 h-7 text-text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 15a5 5 0 0 1-5-5 5 5 0 0 1 10 0v1a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-3a1 1 0 0 0-2 0v1a3 3 0 0 0 3 3 4 4 0 0 0 4-4 7 7 0 1 0-7 7" />
			</svg>
			<span class="text-[17px] font-bold tracking-tight text-text-primary">CPNT AutoPost</span>
		</div>

		<!-- Nav Menu List -->
		<nav class="flex flex-col gap-1.5">
			{#each navItems as item}
				{@const active = item.pathPattern.test($page?.url?.pathname || '')}
				<a
					href={item.href}
					class="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-colors {active ? 'bg-bg-hover text-text-primary font-semibold' : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'}"
				>
					{#if item.label === 'Composer'}
						<!-- Pen / Thread Compose Icon -->
						<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
							<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
							<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
						</svg>
					{:else if item.label === 'Trending'}
						<!-- Flame / Trending Icon -->
						<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
							<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 3.5z" />
						</svg>
					{:else if item.label === 'Queue'}
						<!-- Calendar / Clock Queue Icon -->
						<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
							<rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
							<line x1="16" y1="2" x2="16" y2="6" />
							<line x1="8" y1="2" x2="8" y2="6" />
							<line x1="3" y1="10" x2="21" y2="10" />
						</svg>
					{:else if item.label === 'Rules'}
						<!-- Sliders / Rule Book Icon -->
						<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
							<line x1="4" y1="21" x2="4" y2="14" />
							<line x1="4" y1="10" x2="4" y2="3" />
							<line x1="12" y1="21" x2="12" y2="12" />
							<line x1="12" y1="8" x2="12" y2="3" />
							<line x1="20" y1="21" x2="20" y2="16" />
							<line x1="20" y1="12" x2="20" y2="3" />
							<line x1="1" y1="14" x2="7" y2="14" />
							<line x1="9" y1="8" x2="15" y2="8" />
							<line x1="17" y1="16" x2="23" y2="16" />
						</svg>
					{:else if item.label === 'Accounts'}
						<!-- At-sign / Threads Accounts Icon -->
						<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
							<circle cx="12" cy="12" r="4" />
							<path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
						</svg>
					{/if}
					<span>{item.label}</span>
				</a>
			{/each}
		</nav>
	</div>

	<!-- Bottom Controls: Theme Toggle & Logout -->
	<div class="flex flex-col gap-1 pt-4 border-t border-hairline">
		<button
			type="button"
			on:click={toggleTheme}
			class="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors text-left"
		>
			{#if isDark}
				<!-- Sun Icon -->
				<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
					<circle cx="12" cy="12" r="5" />
					<line x1="12" y1="1" x2="12" y2="3" />
					<line x1="12" y1="21" x2="12" y2="23" />
					<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
					<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
					<line x1="1" y1="12" x2="3" y2="12" />
					<line x1="21" y1="12" x2="23" y2="12" />
					<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
					<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
				</svg>
				<span>Light Mode</span>
			{:else}
				<!-- Moon Icon -->
				<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
					<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
				</svg>
				<span>Dark Mode</span>
			{/if}
		</button>

		<button
			type="button"
			on:click={handleLogout}
			class="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-text-secondary hover:text-status-danger hover:bg-bg-hover transition-colors text-left"
		>
			<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
				<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
				<polyline points="16 17 21 12 16 7" />
				<line x1="21" y1="12" x2="9" y2="12" />
			</svg>
			<span>Keluar</span>
		</button>
	</div>
</aside>

<!-- Mobile Fixed Bottom Navigation Bar -->
<nav class="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-bg-primary border-t border-hairline flex items-center justify-around px-2 z-50">
	{#each navItems as item}
		{@const active = item.pathPattern.test($page?.url?.pathname || '')}
		<a
			href={item.href}
			class="flex flex-col items-center justify-center p-2 rounded-lg transition-colors {active ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'}"
			aria-label={item.label}
		>
			{#if item.label === 'Composer'}
				<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={active ? '2.2' : '1.75'}>
					<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
					<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
				</svg>
			{:else if item.label === 'Trending'}
				<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={active ? '2.2' : '1.75'}>
					<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 3.5z" />
				</svg>
			{:else if item.label === 'Queue'}
				<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={active ? '2.2' : '1.75'}>
					<rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
					<line x1="16" y1="2" x2="16" y2="6" />
					<line x1="8" y1="2" x2="8" y2="6" />
					<line x1="3" y1="10" x2="21" y2="10" />
				</svg>
			{:else if item.label === 'Rules'}
				<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={active ? '2.2' : '1.75'}>
					<line x1="4" y1="21" x2="4" y2="14" />
					<line x1="4" y1="10" x2="4" y2="3" />
					<line x1="12" y1="21" x2="12" y2="12" />
					<line x1="12" y1="8" x2="12" y2="3" />
					<line x1="20" y1="21" x2="20" y2="16" />
					<line x1="20" y1="12" x2="20" y2="3" />
				</svg>
			{:else if item.label === 'Accounts'}
				<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={active ? '2.2' : '1.75'}>
					<circle cx="12" cy="12" r="4" />
					<path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
				</svg>
			{/if}
		</a>
	{/each}
	<button
		type="button"
		on:click={toggleTheme}
		class="p-2 text-text-muted hover:text-text-secondary"
		aria-label="Toggle Theme"
	>
		{#if isDark}
			<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
				<circle cx="12" cy="12" r="5" />
				<line x1="12" y1="1" x2="12" y2="3" />
				<line x1="12" y1="21" x2="12" y2="23" />
			</svg>
		{:else}
			<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
				<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
			</svg>
		{/if}
	</button>
</nav>
