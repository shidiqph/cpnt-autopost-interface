<script>
	import { onMount } from 'svelte'
	import { page } from '$app/stores'
	import { accountsApi } from '$lib/api.js'

	let accounts = []
	let isLoading = true
	let errorMessage = ''
	let successMessage = ''

	onMount(() => {
		// Check URL parameters from OAuth callback
		const query = $page?.url?.searchParams || new URLSearchParams()
		if (query.get('connected') === 'success') {
			const uname = query.get('username')
			successMessage = uname
				? `Berhasil menghubungkan akun Meta Threads @${uname}!`
				: 'Berhasil menghubungkan akun Meta Threads!'
		}
		if (query.get('error')) {
			errorMessage = decodeURIComponent(query.get('error'))
		}

		loadAccounts()
	})

	async function loadAccounts() {
		isLoading = true
		try {
			accounts = await accountsApi.list()
		} catch (err) {
			errorMessage = err.message || 'Gagal memuat akun Threads.'
		} finally {
			isLoading = false
		}
	}

	function handleConnectThreads() {
		// Redirect to backend OAuth connect endpoint
		window.location.href = '/api/v1/oauth/threads/connect'
	}

	async function handleDisconnect(id, username) {
		if (!confirm(`Putuskan tautan akun Threads @${username}?`)) return

		try {
			await accountsApi.disconnect(id)
			accounts = accounts.filter(a => a.id !== id)
			successMessage = `Akun @${username} berhasil diputuskan.`
		} catch (err) {
			errorMessage = err.message || 'Gagal memutuskan tautan akun.'
		}
	}

	function formatDaysRemaining(expiresAt) {
		if (!expiresAt) return ''
		const diffMs = new Date(expiresAt).getTime() - Date.now()
		const diffDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))
		return `${diffDays} hari lagi`
	}
</script>

<svelte:head>
	<title>Accounts — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-4xl mx-auto p-4 md:p-8">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
		<div class="flex flex-col gap-1">
			<h1 class="text-[20px] font-bold tracking-tight text-text-primary">Akun Meta Threads</h1>
			<p class="text-[14px] text-text-secondary">Kelola akun Threads tujuan untuk publikasi otomatis utas Shopee</p>
		</div>

		<button
			type="button"
			on:click={handleConnectThreads}
			class="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-accent-primary text-bg-primary text-[14px] font-semibold hover:opacity-90 transition-opacity self-start sm:self-auto"
		>
			<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="12" cy="12" r="4" />
				<path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
			</svg>
			<span>+ Hubungkan Akun Threads</span>
		</button>
	</div>

	<!-- Alerts -->
	{#if errorMessage}
		<div class="mb-6 p-4 rounded-xl text-[14px] text-status-danger bg-status-danger/10 border border-status-danger/20 flex items-center justify-between">
			<span>{errorMessage}</span>
			<button type="button" on:click={() => errorMessage = ''} class="text-status-danger p-1">✕</button>
		</div>
	{/if}

	{#if successMessage}
		<div class="mb-6 p-4 rounded-xl text-[14px] text-text-primary bg-bg-secondary border border-hairline flex items-center justify-between">
			<span>{successMessage}</span>
			<button type="button" on:click={() => successMessage = ''} class="text-text-secondary p-1">✕</button>
		</div>
	{/if}

	<!-- Accounts List -->
	{#if isLoading}
		<div class="py-16 text-center text-text-muted text-[14px]">
			Memuat akun...
		</div>
	{:else if accounts.length === 0}
		<div class="py-16 text-center rounded-2xl border border-hairline bg-bg-primary flex flex-col items-center gap-4">
			<div class="w-12 h-12 rounded-full border border-hairline flex items-center justify-center">
				<svg class="w-6 h-6 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
					<circle cx="12" cy="12" r="4" />
					<path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
				</svg>
			</div>
			<div class="flex flex-col gap-1">
				<span class="text-[15px] font-semibold text-text-primary">Belum ada akun Threads terhubung</span>
				<p class="text-[13px] text-text-muted max-w-sm">
					Hubungkan minimal satu akun Meta Threads untuk mulai menjadwalkan postingan secara otomatis.
				</p>
			</div>
			<button
				type="button"
				on:click={handleConnectThreads}
				class="mt-2 px-5 py-2.5 rounded-full bg-accent-primary text-bg-primary text-[14px] font-semibold hover:opacity-90 transition-opacity"
			>
				Hubungkan Akun Threads Sekarang
			</button>
		</div>
	{:else}
		<div class="flex flex-col gap-3">
			{#each accounts as acc}
				<div class="p-5 rounded-2xl border border-hairline bg-bg-primary flex items-center justify-between gap-4 transition-colors hover:border-border-strong">
					<div class="flex items-center gap-3.5 min-w-0">
						<!-- Avatar -->
						<div class="w-11 h-11 rounded-full bg-bg-secondary border border-hairline overflow-hidden shrink-0 flex items-center justify-center">
							{#if acc.avatar_url}
								<img src={acc.avatar_url} alt={acc.username} class="w-full h-full object-cover" />
							{:else}
								<svg class="w-6 h-6 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
									<circle cx="12" cy="8" r="4" />
									<path d="M20 21a8 8 0 1 0-16 0" />
								</svg>
							{/if}
						</div>

						<div class="flex flex-col min-w-0">
							<div class="flex items-center gap-2">
								<span class="text-[15px] font-bold text-text-primary truncate">@{acc.username}</span>
								<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-bg-secondary border border-hairline text-text-secondary">
									Terhubung
								</span>
							</div>
							<span class="text-[12px] text-text-muted tabular-nums">
								Masa berlaku token: {formatDaysRemaining(acc.token_expires_at)} (auto-refresh otomatis)
							</span>
						</div>
					</div>

					<!-- Disconnect Button -->
					<button
						type="button"
						on:click={() => handleDisconnect(acc.id, acc.username)}
						class="px-3.5 py-1.5 rounded-xl border border-hairline text-[13px] font-medium text-text-muted hover:text-status-danger hover:border-status-danger/30 hover:bg-bg-hover transition-colors shrink-0"
					>
						Putuskan
					</button>
				</div>
			{/each}
		</div>
	{/if}
</div>
