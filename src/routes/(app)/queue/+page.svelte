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

	// Insights state
	let syncingIds = {}
	let insightErrors = {}
	let expandedInsights = {}
	let isSyncingAll = false
	let syncAllProgress = ''

	$: publishedMediaPosts = posts.filter(p => hasPublishedMedia(p))
	$: syncedInsightPosts = publishedMediaPosts.filter(p => p.insights)
	$: summaryStats = syncedInsightPosts.reduce(
		(acc, p) => {
			acc.views += p.insights?.views || 0
			acc.likes += p.insights?.likes || 0
			acc.replies += p.insights?.replies || 0
			acc.reposts += p.insights?.reposts || 0
			acc.shares += p.insights?.shares || 0
			return acc
		},
		{ views: 0, likes: 0, replies: 0, reposts: 0, shares: 0 }
	)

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

	async function handleSyncInsights(postId) {
		syncingIds = { ...syncingIds, [postId]: true }
		insightErrors = { ...insightErrors, [postId]: '' }

		try {
			const res = await postsApi.syncInsights(postId)
			posts = posts.map(p =>
				p.id === postId
					? {
						...p,
						insights: res.insights,
						insights_updated_at: res.insights_updated_at
					}
					: p
			)
		} catch (err) {
			insightErrors = {
				...insightErrors,
				[postId]: err.message || 'Gagal mengambil insight dari Meta Threads.'
			}
			return { ok: false, status: err.status }
		} finally {
			syncingIds = { ...syncingIds, [postId]: false }
		}
		return { ok: true }
	}

	async function handleSyncAllInsights() {
		const targets = publishedMediaPosts
		if (targets.length === 0 || isSyncingAll) return

		isSyncingAll = true
		errorMessage = ''
		let successCount = 0

		for (let i = 0; i < targets.length; i++) {
			syncAllProgress = `${i + 1}/${targets.length}`
			const result = await handleSyncInsights(targets[i].id)
			if (result.ok) {
				successCount++
			} else if (result.status === 403) {
				// Stop immediately if account lacks threads_manage_insights permission
				errorMessage = 'Akun Threads belum memiliki izin threads_manage_insights. Putuskan lalu hubungkan ulang akun di menu Accounts.'
				break
			}
		}

		isSyncingAll = false
		syncAllProgress = ''
		if (successCount > 0) {
			successMessage = `Berhasil memperbarui insight untuk ${successCount} postingan.`
		}
	}

	function toggleExpandInsights(postId) {
		expandedInsights = {
			...expandedInsights,
			[postId]: !expandedInsights[postId]
		}
	}

	function hasPublishedMedia(post) {
		return Array.isArray(post?.published_post_ids) && post.published_post_ids.length > 0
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

	function formatNumber(n) {
		return new Intl.NumberFormat('id-ID').format(n || 0)
	}

	function getThreadPosts(threadPayload) {
		if (!threadPayload) return []
		if (Array.isArray(threadPayload)) return threadPayload
		if (threadPayload.posts && Array.isArray(threadPayload.posts)) return threadPayload.posts
		return []
	}

	function getThreadFirstPost(threadPayload) {
		const list = getThreadPosts(threadPayload)
		return list[0] || ''
	}

	function calcRetention(rootViews, partViews) {
		if (!rootViews || rootViews <= 0) return null
		return Math.min(100, Math.round((partViews / rootViews) * 100))
	}
</script>

<svelte:head>
	<title>Queue — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-5xl mx-auto p-4 md:p-8">
	<!-- Header -->
	<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
		<div class="flex flex-col gap-1">
			<h1 class="text-[20px] font-bold tracking-tight text-text-primary">Antrean & Insight Threads</h1>
			<p class="text-[14px] text-text-secondary">Pantau status publikasi otomatis dan performa insight setiap utas yang telah terbit</p>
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

	<!-- Performance Summary Strip (visible when published posts exist) -->
	{#if !isLoading && publishedMediaPosts.length > 0}
		<div class="mb-6 p-4 md:p-5 rounded-2xl border border-hairline bg-bg-primary flex flex-col md:flex-row md:items-center justify-between gap-4">
			<div class="flex flex-col gap-2">
				<div class="flex items-center gap-2">
					<span class="text-[12px] font-semibold uppercase tracking-wider text-text-secondary">Ringkasan Insight Terpublikasi</span>
					<span class="text-[11px] font-mono text-text-muted">({syncedInsightPosts.length}/{publishedMediaPosts.length} tersinkron)</span>
				</div>
				<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
					<div class="flex items-baseline gap-1.5">
						<span class="text-[18px] font-bold font-mono tabular-nums text-text-primary">{formatNumber(summaryStats.views)}</span>
						<span class="text-[12px] text-text-muted">Views</span>
					</div>
					<div class="flex items-baseline gap-1.5">
						<span class="text-[18px] font-bold font-mono tabular-nums text-text-primary">{formatNumber(summaryStats.likes)}</span>
						<span class="text-[12px] text-text-muted">Likes</span>
					</div>
					<div class="flex items-baseline gap-1.5">
						<span class="text-[18px] font-bold font-mono tabular-nums text-text-primary">{formatNumber(summaryStats.replies)}</span>
						<span class="text-[12px] text-text-muted">Replies</span>
					</div>
					<div class="flex items-baseline gap-1.5">
						<span class="text-[18px] font-bold font-mono tabular-nums text-text-primary">{formatNumber(summaryStats.reposts)}</span>
						<span class="text-[12px] text-text-muted">Reposts</span>
					</div>
					<div class="flex items-baseline gap-1.5">
						<span class="text-[18px] font-bold font-mono tabular-nums text-text-primary">{formatNumber(summaryStats.shares)}</span>
						<span class="text-[12px] text-text-muted">Shares</span>
					</div>
				</div>
			</div>

			<button
				type="button"
				on:click={handleSyncAllInsights}
				disabled={isSyncingAll}
				class="px-4 py-2 rounded-xl border border-hairline bg-bg-secondary hover:bg-bg-hover text-[13px] font-semibold text-text-primary transition-colors flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
			>
				<svg class="w-3.5 h-3.5 {isSyncingAll ? 'animate-spin' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M21 12a9 9 0 1 1-2.64-6.36" />
					<polyline points="21 3 21 9 15 9" />
				</svg>
				<span>{isSyncingAll ? `Menarik ${syncAllProgress}...` : 'Sync Semua Insight'}</span>
			</button>
		</div>
	{/if}

	<!-- Alerts -->
	{#if errorMessage}
		<div class="mb-6 p-4 rounded-xl text-[14px] text-status-danger bg-status-danger/10 border border-status-danger/20 flex items-center justify-between gap-3">
			<span>
				{errorMessage}
				{#if errorMessage.includes('threads_manage_insights')}
					<a href="/accounts" class="underline font-semibold ml-1">Buka Menu Accounts →</a>
				{/if}
			</span>
			<button type="button" on:click={() => errorMessage = ''} class="text-status-danger p-1 shrink-0">✕</button>
		</div>
	{/if}

	{#if successMessage}
		<div class="mb-6 p-4 rounded-xl text-[14px] text-text-primary bg-bg-secondary border border-hairline flex items-center justify-between gap-3">
			<span>{successMessage}</span>
			<button type="button" on:click={() => successMessage = ''} class="text-text-secondary p-1 shrink-0">✕</button>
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
			{#each posts as post (post.id)}
				{@const threadTexts = getThreadPosts(post.thread_payload)}
				{@const firstPostText = threadTexts[0] || ''}
				{@const canSyncInsights = hasPublishedMedia(post)}
				<div class="p-5 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-4 transition-colors hover:border-border-strong">
					<div class="flex flex-col md:flex-row md:items-start justify-between gap-4">
						<!-- Post Content Info -->
						<div class="flex-1 flex flex-col gap-2.5 min-w-0">
							<!-- Metadata Bar -->
							<div class="flex items-center gap-2.5 text-[13px] text-text-secondary flex-wrap">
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
							{#if canSyncInsights}
								<button
									type="button"
									on:click={() => handleSyncInsights(post.id)}
									disabled={syncingIds[post.id]}
									class="px-3 py-1.5 rounded-xl border border-hairline bg-bg-secondary hover:bg-bg-hover text-[13px] font-medium text-text-primary transition-colors flex items-center gap-1.5 disabled:opacity-50"
									title="Ambil data views, likes, replies, reposts & shares terbaru dari Meta Threads"
								>
									<svg class="w-3.5 h-3.5 {syncingIds[post.id] ? 'animate-spin' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<path d="M21 12a9 9 0 1 1-2.64-6.36" />
										<polyline points="21 3 21 9 15 9" />
									</svg>
									<span>{syncingIds[post.id] ? 'Menarik...' : (post.insights ? 'Refresh Insight' : 'Tarik Insight')}</span>
								</button>
							{/if}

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

					<!-- Post Insights Section -->
					{#if canSyncInsights}
						<div class="pt-3.5 border-t border-hairline flex flex-col gap-3">
							{#if insightErrors[post.id]}
								<div class="p-3 rounded-xl text-[12px] text-status-danger bg-status-danger/10 border border-status-danger/20 flex items-center justify-between gap-2">
									<span>
										{insightErrors[post.id]}
										{#if insightErrors[post.id].includes('threads_manage_insights')}
											<a href="/accounts" class="underline font-semibold ml-1">Buka Accounts →</a>
										{/if}
									</span>
									<button type="button" on:click={() => insightErrors = { ...insightErrors, [post.id]: '' }} class="p-0.5 shrink-0">✕</button>
								</div>
							{/if}

							{#if post.insights}
								<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
									<!-- Metrics Strip -->
									<div class="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-3 sm:gap-5">
										<div class="flex items-center gap-1.5" title="Total Tayangan (Utas 1)">
											<svg class="w-3.5 h-3.5 text-text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
												<circle cx="12" cy="12" r="3" />
											</svg>
											<span class="text-[13px] font-mono font-semibold tabular-nums text-text-primary">{formatNumber(post.insights.views)}</span>
											<span class="text-[11px] text-text-muted">Views</span>
										</div>

										<div class="flex items-center gap-1.5" title="Total Likes">
											<svg class="w-3.5 h-3.5 text-text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
											</svg>
											<span class="text-[13px] font-mono font-semibold tabular-nums text-text-primary">{formatNumber(post.insights.likes)}</span>
											<span class="text-[11px] text-text-muted">Likes</span>
										</div>

										<div class="flex items-center gap-1.5" title="Total Balasan">
											<svg class="w-3.5 h-3.5 text-text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
											</svg>
											<span class="text-[13px] font-mono font-semibold tabular-nums text-text-primary">{formatNumber(post.insights.replies)}</span>
											<span class="text-[11px] text-text-muted">Replies</span>
										</div>

										<div class="flex items-center gap-1.5" title="Total Reposts">
											<svg class="w-3.5 h-3.5 text-text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<polyline points="17 1 21 5 17 9" />
												<path d="M3 11V9a4 4 0 0 1 4-4h14" />
												<polyline points="7 23 3 19 7 15" />
												<path d="M21 13v2a4 4 0 0 1-4 4H3" />
											</svg>
											<span class="text-[13px] font-mono font-semibold tabular-nums text-text-primary">{formatNumber(post.insights.reposts)}</span>
											<span class="text-[11px] text-text-muted">Reposts</span>
										</div>

										<div class="flex items-center gap-1.5" title="Total Quotes">
											<svg class="w-3.5 h-3.5 text-text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
												<path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
											</svg>
											<span class="text-[13px] font-mono font-semibold tabular-nums text-text-primary">{formatNumber(post.insights.quotes)}</span>
											<span class="text-[11px] text-text-muted">Quotes</span>
										</div>

										<div class="flex items-center gap-1.5" title="Total Shares">
											<svg class="w-3.5 h-3.5 text-text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<line x1="22" y1="2" x2="11" y2="13" />
												<polygon points="22 2 15 22 11 13 2 9 22 2" />
											</svg>
											<span class="text-[13px] font-mono font-semibold tabular-nums text-text-primary">{formatNumber(post.insights.shares)}</span>
											<span class="text-[11px] text-text-muted">Shares</span>
										</div>
									</div>

									<!-- Sync Timestamp & Per-Post Breakdown Toggle -->
									<div class="flex items-center gap-3 text-[11px] text-text-muted shrink-0">
										{#if post.insights_updated_at || post.insights.fetched_at}
											<span class="font-mono tabular-nums">
												Sync: {formatDateTime(post.insights_updated_at || post.insights.fetched_at)}
											</span>
										{/if}

										{#if post.insights.per_post && post.insights.per_post.length > 1}
											<button
												type="button"
												on:click={() => toggleExpandInsights(post.id)}
												class="px-2.5 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary font-medium transition-colors"
											>
												{expandedInsights[post.id] ? 'Sembunyikan Utas' : `Detail per Utas (${post.insights.per_post.length})`}
											</button>
										{/if}
									</div>
								</div>

								<!-- Expanded Per-Post Breakdown -->
								{#if expandedInsights[post.id] && post.insights.per_post && post.insights.per_post.length > 1}
									<div class="p-3 rounded-xl bg-bg-secondary border border-hairline flex flex-col gap-2">
										<div class="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
											Performa & Retensi per Utas
										</div>
										<div class="flex flex-col divide-y divide-hairline">
											{#each post.insights.per_post as item, idx}
												{@const retention = idx === 0 ? 100 : calcRetention(post.insights.per_post[0]?.views, item.views)}
												<div class="py-2 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
													<div class="flex items-center gap-2 min-w-0">
														<span class="px-1.5 py-0.5 rounded bg-bg-primary border border-hairline font-mono text-[11px] font-semibold text-text-primary shrink-0">
															{idx === 0 ? 'Utas 1 · Hook' : `Utas ${idx + 1}`}
														</span>
														<span class="text-text-secondary truncate">
															{threadTexts[idx] || item.media_id}
														</span>
													</div>

													<div class="flex items-center gap-3 font-mono tabular-nums text-[11px] text-text-primary shrink-0">
														<span>{formatNumber(item.views)} views</span>
														{#if retention !== null && idx > 0}
															<span class="px-1.5 py-0.5 rounded bg-bg-primary border border-hairline text-text-secondary">
																{retention}% retensi
															</span>
														{/if}
														<span class="text-text-muted">·</span>
														<span>{formatNumber(item.likes)} likes</span>
														<span>{formatNumber(item.replies)} replies</span>
													</div>
												</div>
											{/each}
										</div>
									</div>
								{/if}
							{:else}
								<div class="flex items-center justify-between gap-2 text-[12px] text-text-muted">
									<span>Belum ada data insight tersimpan. Klik <strong class="text-text-primary">Tarik Insight</strong> untuk mengambil performa dari Meta Threads.</span>
								</div>
							{/if}
						</div>
					{/if}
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
