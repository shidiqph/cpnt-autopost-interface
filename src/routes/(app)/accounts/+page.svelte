<script>
	import { onMount } from 'svelte'
	import { page } from '$app/stores'
	import { accountsApi } from '$lib/api.js'

	let accounts = []
	let isLoading = true
	let errorMessage = ''
	let successMessage = ''

	// Per-account slot states
	let editedSlots = {}
	let newSlotTime = {}
	let isSavingSlots = {}
	let slotMessage = {}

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
			initializeAccountSlots()
		} catch (err) {
			errorMessage = err.message || 'Gagal memuat akun Threads.'
		} finally {
			isLoading = false
		}
	}

	function initializeAccountSlots() {
		editedSlots = {}
		newSlotTime = {}
		isSavingSlots = {}
		slotMessage = {}
		for (const acc of accounts) {
			editedSlots[acc.id] = acc.posting_slots && acc.posting_slots.length > 0
				? [...acc.posting_slots]
				: ['09:30', '12:30', '16:00', '19:30', '21:15']
			newSlotTime[acc.id] = '14:00'
		}
	}

	function isSlotsChanged(accId) {
		const original = accounts.find(a => a.id === accId)?.posting_slots || ['09:30', '12:30', '16:00', '19:30', '21:15']
		const current = editedSlots[accId] || []
		if (original.length !== current.length) return true
		return original.some((val, idx) => val !== current[idx])
	}

	function handleAddSlot(accId) {
		const val = newSlotTime[accId]
		if (!val) return
		const current = editedSlots[accId] || []
		if (current.includes(val)) {
			slotMessage[accId] = { type: 'error', text: `Jam ${val} sudah ada dalam daftar jadwal.` }
			return
		}
		const updated = [...current, val].sort()
		editedSlots[accId] = updated
		slotMessage[accId] = null
	}

	function handleRemoveSlot(accId, slotToRemove) {
		const current = editedSlots[accId] || []
		if (current.length <= 1) {
			slotMessage[accId] = { type: 'error', text: 'Minimal harus ada 1 jam tayang.' }
			return
		}
		editedSlots[accId] = current.filter(s => s !== slotToRemove)
		slotMessage[accId] = null
	}

	function handleApplyPreset(accId, presetSlots) {
		editedSlots[accId] = [...presetSlots].sort()
		slotMessage[accId] = null
	}

	function handleResetSlots(accId) {
		const original = accounts.find(a => a.id === accId)?.posting_slots || ['09:30', '12:30', '16:00', '19:30', '21:15']
		editedSlots[accId] = [...original]
		slotMessage[accId] = null
	}

	async function handleSaveSlots(accId) {
		const slots = editedSlots[accId]
		if (!slots || slots.length === 0) return
		isSavingSlots[accId] = true
		slotMessage[accId] = null

		try {
			const res = await accountsApi.updateSlots(accId, slots)
			const cleanSlots = res.slots || slots
			const targetAcc = accounts.find(a => a.id === accId)
			if (targetAcc) {
				targetAcc.posting_slots = cleanSlots
			}
			editedSlots[accId] = [...cleanSlots]
			slotMessage[accId] = { type: 'success', text: 'Jadwal jam tayang akun berhasil diperbarui!' }
			setTimeout(() => {
				if (slotMessage[accId]?.type === 'success') {
					slotMessage[accId] = null
				}
			}, 3500)
		} catch (err) {
			slotMessage[accId] = { type: 'error', text: err.message || 'Gagal menyimpan jadwal jam tayang.' }
		} finally {
			isSavingSlots[accId] = false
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
			<p class="text-[14px] text-text-secondary">Kelola akun Threads tujuan dan preset jam tayang autopilot masing-masing</p>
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
		<div class="flex flex-col gap-5">
			{#each accounts as acc (acc.id)}
				<div class="p-6 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-5 transition-colors hover:border-border-strong">
					<!-- Account Identity Top Row -->
					<div class="flex items-center justify-between gap-4">
						<div class="flex items-center gap-3.5 min-w-0">
							<!-- Avatar -->
							<div class="w-12 h-12 rounded-full bg-bg-secondary border border-hairline overflow-hidden shrink-0 flex items-center justify-center">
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
									<span class="text-[16px] font-bold text-text-primary truncate">@{acc.username}</span>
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

					<!-- Preset Jam Tayang Configuration Section -->
					<div class="pt-5 border-t border-hairline flex flex-col gap-4">
						<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<svg class="w-4 h-4 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<circle cx="12" cy="12" r="10" />
									<polyline points="12 6 12 12 16 14" />
								</svg>
								<span class="text-[14px] font-semibold text-text-primary">Preset Jam Tayang Default (WIB)</span>
							</div>
							<span class="text-[12px] text-text-muted">
								Digunakan autopilot saat Auto-Slot & Bulk Schedule
							</span>
						</div>

						<!-- Quick Presets -->
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-[11px] font-medium text-text-secondary uppercase tracking-wider mr-1">Rekomendasi:</span>
							<button
								type="button"
								on:click={() => handleApplyPreset(acc.id, ['09:30', '12:30', '16:00', '19:30', '21:15'])}
								class="text-[12px] px-2.5 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary transition-colors"
							>
								⚡ 5x Sehari (Default)
							</button>
							<button
								type="button"
								on:click={() => handleApplyPreset(acc.id, ['12:00', '17:00', '20:00'])}
								class="text-[12px] px-2.5 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary transition-colors"
							>
								🔥 3x Prime Time
							</button>
							<button
								type="button"
								on:click={() => handleApplyPreset(acc.id, ['10:00', '13:00', '16:30', '19:30', '21:30'])}
								class="text-[12px] px-2.5 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary transition-colors"
							>
								🎯 5x Weekend/Gajian
							</button>
						</div>

						<!-- Active Slot Chips -->
						<div class="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-bg-secondary border border-hairline min-h-[50px]">
							{#if (editedSlots[acc.id] || []).length === 0}
								<span class="text-[13px] text-text-muted italic">Belum ada jam tayang. Tambahkan minimal satu jam.</span>
							{:else}
								{#each (editedSlots[acc.id] || []) as slot (slot)}
									<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-primary border border-hairline text-[13px] font-mono font-semibold text-text-primary shadow-xs">
										<span>{slot} WIB</span>
										<button
											type="button"
											on:click={() => handleRemoveSlot(acc.id, slot)}
											class="text-text-muted hover:text-status-danger p-0.5 rounded transition-colors"
											title="Hapus jam ini"
										>
											✕
										</button>
									</span>
								{/each}
							{/if}
						</div>

						<!-- Add New Slot Row & Action Buttons -->
						<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
							<div class="flex items-center gap-2">
								<input
									type="time"
									bind:value={newSlotTime[acc.id]}
									class="px-3 py-1.5 rounded-xl border border-hairline bg-bg-primary text-[13px] font-mono text-text-primary focus:outline-none focus:border-border-strong"
								/>
								<button
									type="button"
									on:click={() => handleAddSlot(acc.id)}
									class="px-3.5 py-1.5 rounded-xl border border-hairline bg-bg-secondary hover:bg-bg-hover text-[13px] font-semibold text-text-primary transition-colors"
								>
									+ Tambah Jam
								</button>
							</div>

							<!-- Save / Reset Controls -->
							{#if isSlotsChanged(acc.id)}
								<div class="flex items-center gap-2 self-end sm:self-auto">
									<button
										type="button"
										on:click={() => handleResetSlots(acc.id)}
										class="px-3 py-1.5 rounded-xl text-[12px] font-medium text-text-secondary hover:text-text-primary transition-colors"
									>
										Batal
									</button>
									<button
										type="button"
										on:click={() => handleSaveSlots(acc.id)}
										disabled={isSavingSlots[acc.id] || (editedSlots[acc.id] || []).length === 0}
										class="px-4 py-1.5 rounded-xl bg-accent-primary text-bg-primary text-[13px] font-semibold hover:opacity-90 transition-opacity flex items-center gap-1.5 disabled:opacity-50"
									>
										{#if isSavingSlots[acc.id]}
											<svg class="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
												<path d="M12 2a10 10 0 0 1 10 10" />
											</svg>
											<span>Menyimpan...</span>
										{:else}
											<span>Simpan Jadwal</span>
										{/if}
									</button>
								</div>
							{/if}
						</div>

						<!-- Per-Account Feedback Message -->
						{#if slotMessage[acc.id]}
							<div class="p-3 rounded-xl text-[12px] flex items-center justify-between {slotMessage[acc.id].type === 'success' ? 'bg-bg-secondary border border-hairline text-text-primary' : 'bg-status-danger/10 border border-status-danger/20 text-status-danger'}">
								<span>{slotMessage[acc.id].text}</span>
								<button type="button" on:click={() => slotMessage[acc.id] = null} class="p-0.5 hover:opacity-75">✕</button>
							</div>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
