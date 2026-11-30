<script>
	import { onMount } from 'svelte'
	import { postsApi } from '$lib/api.js'

	let posts = []
	let currentStatusFilter = ''
	let isLoading = true
	let errorMessage = ''
	let successMessage = ''

	// Reschedule modal state
	let editingPost = null
	let newScheduledTime = ''
	let isUpdating = false

	onMount(loadQueue)

	async function loadQueue() {
		isLoading = true
		errorMessage = ''
		try {
			posts = await postsApi.list(currentStatusFilter)
		} catch (err) {
			errorMessage = err.message || 'Gagal memuat daftar antrean.'
		} finally {
			isLoading = false
		}
	}

	function handleFilterChange(status) {
		currentStatusFilter = status
		loadQueue()
	}

	async function handleDelete(id) {
		if (!confirm('Apakah Anda yakin ingin membatalkan dan menghapus antrean postingan ini?')) {
			return
		}

		try {
			await postsApi.delete(id)
			posts = posts.filter(p => p.id !== id)
			successMessage = 'Postingan berhasil dihapus dari antrean.'
		} catch (err) {
			errorMessage = err.message || 'Gagal menghapus antrean.'
		}
	}

	function openRescheduleModal(post) {
		editingPost = post
		const dateObj = new Date(post.scheduled_at)
		newScheduledTime = new Date(dateObj.getTime() - dateObj.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
	}

	async function handleSaveReschedule() {
		if (!editingPost || !newScheduledTime) return

		isUpdating = true
		try {
			const updated = await postsApi.update(editingPost.id, {
				scheduled_at: new Date(newScheduledTime).toISOString(),
				thread_payload: editingPost.thread_payload,
				media_url: editingPost.media_url
			})

			posts = posts.map(p => p.id === updated.id ? { ...p, ...updated } : p)
			successMessage = 'Jadwal postingan berhasil diperbarui.'
			editingPost = null
		} catch (err) {
			errorMessage = err.message || 'Gagal memperbarui jadwal.'
		} finally {
			isUpdating = false
		}
	}

	function formatDateTime(isoString) {
		if (!isoString) return '-'
		const d = new Date(isoString)
		return d.toLocaleString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		})
	}

	function getThreadFirstPost(threadPayload) {
		if (!threadPayload) return ''
		if (Array.isArray(threadPayload)) {
			return threadPayload[0] || ''
		}
		if (threadPayload.posts && Array.isArray(threadPayload.posts)) {
			return threadPayload.posts[0] || ''
		}
		return ''
	}
</script>

<svelte:head>
	<title>Queue — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-5xl mx-auto p-4 md:p-8">
	<!-- Header -->
	<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
		<div class="flex flex-col gap-1">
			<h1 class="text-[20px] font-bold tracking-tight text-text-primary">Antrean Publikasi Threads</h1>
			<p class="text-[14px] text-text-secondary">Pantau status publikasi otomatis dan jadwal utas Shopee Affiliate</p>
		</div>

		<!-- Status Filter Tabs -->
		<div class="flex items-center gap-1 p-1 bg-bg-secondary rounded-xl border border-hairline shrink-0">
			{#each [
				{ label: 'Semua', value: '' },
				{ label: 'Pending', value: 'pending' },
				{ label: 'Published', value: 'published' },
				{ label: 'Failed', value: 'failed' }
			] as tab}
				<button
					type="button"
					on:click={() => handleFilterChange(tab.value)}
					class="px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-all {currentStatusFilter === tab.value ? 'bg-bg-primary text-text-primary border border-hairline shadow-sm' : 'text-text-muted hover:text-text-secondary'}"
				>
					{tab.label}
				</button>
			{/each}
		</div>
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

	<!-- Queue List -->
	{#if isLoading}
		<div class="py-16 text-center text-text-muted text-[14px]">
			Memuat antrean...
		</div>
	{:else if posts.length === 0}
		<div class="py-16 text-center rounded-2xl border border-hairline bg-bg-primary flex flex-col items-center gap-3">
			<svg class="w-8 h-8 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
				<rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
				<line x1="16" y1="2" x2="16" y2="6" />
				<line x1="8" y1="2" x2="8" y2="6" />
				<line x1="3" y1="10" x2="21" y2="10" />
			</svg>
			<span class="text-[15px] font-semibold text-text-primary">Tidak ada antrean {currentStatusFilter ? `berstatus ${currentStatusFilter}` : ''}</span>
			<a href="/composer" class="text-[13px] font-semibold text-accent-primary hover:underline">
				+ Buat Utas Baru Sekarang
			</a>
		</div>
	{:else}
		<div class="flex flex-col gap-3">
			{#each posts as post}
				{@const firstPostText = getThreadFirstPost(post.thread_payload)}
				<div class="p-5 rounded-2xl border border-hairline bg-bg-primary flex flex-col md:flex-row md:items-start justify-between gap-5 transition-colors hover:border-border-strong">
					<!-- Post Content Info -->
					<div class="flex-1 flex flex-col gap-2.5 min-w-0">
						<!-- Metadata Bar -->
						<div class="flex items-center gap-3 text-[13px] text-text-secondary flex-wrap">
							<span class="font-semibold text-text-primary truncate">
								@{post.username || 'akun_threads'}
							</span>
							<span>·</span>
							<span class="font-mono tabular-nums">{formatDateTime(post.scheduled_at)}</span>
							<span>·</span>
							<span class="text-[12px] font-medium text-text-muted px-2 py-0.5 rounded-full bg-bg-secondary border border-hairline">
								{post.post_count} posts
							</span>

							{#if post.topic}
								<span class="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-accent-primary text-bg-primary">
									#{post.topic.replace(/^#/, '')}
								</span>
							{/if}

							<!-- Status Badge -->
							{#if post.status === 'published'}
								<span class="text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-md bg-bg-secondary text-text-primary border border-hairline">
									Published
								</span>
							{:else if post.status === 'failed'}
								<span class="text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-md bg-status-danger/10 text-status-danger border border-status-danger/20">
									Failed
								</span>
							{:else}
								<span class="text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-md bg-bg-secondary text-text-secondary border border-hairline">
									Pending
								</span>
							{/if}
						</div>

						<!-- First Post Content Preview -->
						<p class="text-[14px] leading-relaxed text-text-primary line-clamp-2">
							{firstPostText}
						</p>

						<!-- Affiliate URL Link -->
						<div class="text-[12px] font-mono text-text-muted truncate">
							🔗 {post.affiliate_url}
						</div>

						<!-- Error Log if Failed -->
						{#if post.error_log}
							<div class="text-[12px] font-mono text-status-danger bg-status-danger/10 p-2.5 rounded-lg border border-status-danger/20 mt-1">
								Error: {post.error_log}
							</div>
						{/if}
					</div>

					<!-- Actions Bar -->
					<div class="flex items-center gap-2 shrink-0 self-end md:self-start">
						{#if post.status !== 'published'}
							<button
								type="button"
								on:click={() => openRescheduleModal(post)}
								class="px-3 py-1.5 rounded-xl border border-hairline text-[13px] font-medium text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors"
							>
								Ubah Jadwal
							</button>
						{/if}

						<button
							type="button"
							on:click={() => handleDelete(post.id)}
							class="px-3 py-1.5 rounded-xl border border-hairline text-[13px] font-medium text-text-muted hover:text-status-danger hover:bg-bg-hover transition-colors"
						>
							Hapus
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- Reschedule Modal -->
{#if editingPost}
	<div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
		<div class="w-full max-w-md p-6 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-5">
			<div class="flex items-center justify-between pb-3 border-b border-hairline">
				<h3 class="text-[16px] font-bold text-text-primary">Ubah Waktu Jadwal</h3>
				<button type="button" on:click={() => editingPost = null} class="text-text-muted hover:text-text-primary p-1">✕</button>
			</div>

			<div class="flex flex-col gap-1.5">
				<label for="reschedule-time" class="text-[13px] font-medium text-text-secondary">Waktu Publikasi Baru</label>
				<input
					id="reschedule-time"
					type="datetime-local"
					bind:value={newScheduledTime}
					class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] font-mono text-text-primary focus:outline-none focus:border-border-strong transition-colors"
				/>
			</div>

			<div class="flex items-center justify-end gap-3 pt-3 border-t border-hairline">
				<button
					type="button"
					on:click={() => editingPost = null}
					class="px-4 py-2 rounded-full border border-hairline text-[13px] font-semibold text-text-secondary hover:bg-bg-hover"
				>
					Batal
				</button>
				<button
					type="button"
					on:click={handleSaveReschedule}
					disabled={isUpdating}
					class="px-4 py-2 rounded-full bg-accent-primary text-bg-primary text-[13px] font-semibold hover:opacity-90 disabled:opacity-50"
				>
					{isUpdating ? 'Menyimpan...' : 'Simpan Jadwal'}
				</button>
			</div>
		</div>
	</div>
{/if}
