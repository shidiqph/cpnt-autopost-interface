<script>
	import { onMount } from 'svelte'
	import { trendsApi } from '$lib/api.js'

	let topics = []
	let favorites = []
	let isLoading = true
	let isRefreshing = false
	let searchQuery = ''
	let selectedCategory = 'all'
	let errorMessage = ''
	let statusMessage = ''
	let togglingTopics = {}

	const categories = [
		{ id: 'all', label: 'Semua Tren' },
		{ id: 'beauty', label: 'Beauty & Skincare' },
		{ id: 'gadget', label: 'Gadget & Setup WFH' },
		{ id: 'fashion', label: 'Fashion & OOTD' },
		{ id: 'home', label: 'Home & Living' },
		{ id: 'lifestyle', label: 'Lifestyle & Makanan' }
	]

	$: favoriteByTopic = new Map(favorites.map(f => [f.topic.trim().toLowerCase(), f]))
	$: displayedTopics = selectedCategory === 'favorites'
		? (searchQuery.trim()
			? favorites.filter(f => {
				const q = searchQuery.trim().toLowerCase()
				return (f.topic || '').toLowerCase().includes(q) ||
					(f.viral_angle || '').toLowerCase().includes(q) ||
					(f.suggested_product || '').toLowerCase().includes(q) ||
					(f.tag || '').toLowerCase().includes(q)
			})
			: favorites)
		: topics

	onMount(async () => {
		await Promise.all([
			fetchTrends(false),
			loadFavorites()
		])
	})

	async function loadFavorites() {
		try {
			favorites = (await trendsApi.listFavorites()) || []
		} catch (err) {
			console.error('Failed to load favorite trends:', err)
		}
	}

	async function fetchTrends(forceRefresh = false) {
		if (selectedCategory === 'favorites') {
			if (!forceRefresh) return
			selectedCategory = 'all'
		}

		isLoading = true
		isRefreshing = forceRefresh
		errorMessage = ''
		statusMessage = ''
		try {
			const exclude = forceRefresh ? topics.map(t => t.topic).filter(Boolean) : []
			const res = await trendsApi.list(selectedCategory, searchQuery, {
				refresh: forceRefresh,
				exclude
			})
			topics = res || []
			if (forceRefresh && topics.length > 0) {
				statusMessage = `Berhasil menganalisis ${topics.length} tren segar terbaru via Gemini AI + Live Search.`
			}
		} catch (err) {
			errorMessage = err.message || 'Gagal memuat tren topik saat ini.'
		} finally {
			isLoading = false
			isRefreshing = false
		}
	}

	function handleCategoryChange(catId) {
		selectedCategory = catId
		statusMessage = ''
		if (catId !== 'favorites') {
			fetchTrends(false)
		}
	}

	function handleSearch(e) {
		e.preventDefault()
		if (selectedCategory === 'favorites') {
			selectedCategory = 'all'
		}
		fetchTrends(true)
	}

	function isFavorited(item) {
		if (!item?.topic) return false
		return favoriteByTopic.has(item.topic.trim().toLowerCase())
	}

	async function toggleFavorite(item) {
		const key = (item.topic || '').trim().toLowerCase()
		if (!key || togglingTopics[key]) return

		togglingTopics = { ...togglingTopics, [key]: true }
		errorMessage = ''

		const existing = favoriteByTopic.get(key)
		try {
			if (existing) {
				await trendsApi.removeFavorite(existing.id)
				favorites = favorites.filter(f => f.id !== existing.id)
				statusMessage = `Dihapus dari favorit: "${item.topic}"`
			} else {
				const created = await trendsApi.addFavorite(item)
				favorites = [created, ...favorites.filter(f => f.id !== created.id)]
				statusMessage = `Disimpan ke favorit: "${item.topic}"`
			}
		} catch (err) {
			errorMessage = err.message || 'Gagal memperbarui tren favorit.'
		} finally {
			togglingTopics = { ...togglingTopics, [key]: false }
		}
	}

	function useTopicInComposer(item, targetMode = 'cpnt') {
		const params = new URLSearchParams()
		params.set('topic', item.tag || item.topic)

		if (targetMode === 'listicle') {
			params.set('mode', 'listicle')
			const desc = item.viral_angle ? `${item.topic} — ${item.viral_angle}` : item.topic
			params.set('desc', desc)
		} else {
			if (item.suggested_product) {
				params.set('product', item.suggested_product)
			}
			if (item.viral_angle) {
				params.set('desc', item.viral_angle)
			}
		}

		window.location.href = `/composer?${params.toString()}`
	}
</script>

<svelte:head>
	<title>Trending Topics — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-8 flex flex-col gap-7">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-6">
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				<span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase bg-accent-primary text-bg-primary">
					Trend Hijacking
				</span>
				<span class="text-[12px] text-text-muted">Gemini 3.8 / 4.0 Round-Robin + Live Web Search</span>
			</div>
			<h1 class="text-[26px] sm:text-[30px] font-bold tracking-tight text-text-primary">
				Hot & Viral Topics
			</h1>
			<p class="text-[14px] text-text-secondary max-w-2xl">
				Temukan sudut pandang viral terbaru hari ini di Indonesia, simpan ke favorit, lalu langsung pakai ke Composer CPNT atau Multi-Produk.
			</p>
		</div>

		<a
			href="/composer"
			class="self-start sm:self-auto px-4 py-2.5 rounded-xl border border-hairline bg-bg-secondary hover:bg-bg-hover text-[13px] font-medium transition-colors flex items-center gap-2"
		>
			<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
				<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
				<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
			</svg>
			<span>Buka Composer</span>
		</a>
	</div>

	<!-- Search & Category Filters -->
	<div class="flex flex-col gap-4">
		<!-- Search Form -->
		<form on:submit={handleSearch} class="flex gap-2.5">
			<div class="relative flex-1">
				<div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-text-muted">
					<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<circle cx="11" cy="11" r="8" />
						<line x1="21" y1="21" x2="16.65" y2="16.65" />
					</svg>
				</div>
				<input
					type="text"
					bind:value={searchQuery}
					placeholder="Cari kata kunci spesifik atau kosongkan untuk analisis tren kategori aktif..."
					class="w-full bg-bg-secondary border border-hairline rounded-xl pl-10 pr-4 py-2.5 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong focus:bg-bg-primary transition-all"
				/>
			</div>
			<button
				type="submit"
				disabled={isLoading}
				class="px-5 py-2.5 rounded-xl font-semibold text-[13px] bg-accent-primary text-bg-primary hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0 flex items-center gap-2"
				title="Cari tren & sudut pandang baru secara live tanpa mengulang hasil sebelumnya"
			>
				{#if isLoading}
					<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
						<path d="M12 2a10 10 0 0 1 10 10" />
					</svg>
					<span>{isRefreshing ? 'Mencari Tren Baru...' : 'Menganalisis...'}</span>
				{:else}
					<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M21 12a9 9 0 1 1-2.64-6.36" />
						<polyline points="21 3 21 9 15 9" />
					</svg>
					<span>Analisis AI</span>
				{/if}
			</button>
		</form>

		<!-- Category Filter Pills + Favorites Tab -->
		<div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
			<button
				type="button"
				on:click={() => handleCategoryChange('favorites')}
				class="px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 {selectedCategory === 'favorites' ? 'bg-accent-primary text-bg-primary font-semibold' : 'bg-bg-secondary text-text-primary border border-hairline hover:bg-bg-hover'}"
			>
				<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill={selectedCategory === 'favorites' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2">
					<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
				</svg>
				<span>Favorit ({favorites.length})</span>
			</button>

			<div class="w-px h-5 bg-border-hairline mx-1 shrink-0"></div>

			{#each categories as cat}
				<button
					type="button"
					on:click={() => handleCategoryChange(cat.id)}
					class="px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors {selectedCategory === cat.id ? 'bg-accent-primary text-bg-primary font-semibold' : 'bg-bg-secondary text-text-secondary border border-hairline hover:text-text-primary hover:bg-bg-hover'}"
				>
					{cat.label}
				</button>
			{/each}
		</div>
	</div>

	<!-- Alerts -->
	{#if errorMessage}
		<div class="p-4 rounded-xl border border-status-danger/40 bg-status-danger/10 text-status-danger text-[13px] flex items-center justify-between gap-2">
			<span>{errorMessage}</span>
			<button type="button" on:click={() => errorMessage = ''} class="p-0.5 shrink-0">✕</button>
		</div>
	{/if}

	{#if statusMessage}
		<div class="p-3.5 rounded-xl border border-hairline bg-bg-secondary text-text-primary text-[13px] flex items-center justify-between gap-2">
			<span>{statusMessage}</span>
			<button type="button" on:click={() => statusMessage = ''} class="text-text-muted hover:text-text-primary p-0.5 shrink-0">✕</button>
		</div>
	{/if}

	<!-- Content Grid -->
	{#if isLoading && selectedCategory !== 'favorites'}
		<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
			{#each Array(6) as _}
				<div class="p-5 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-3 animate-pulse">
					<div class="w-16 h-5 bg-bg-secondary rounded"></div>
					<div class="w-3/4 h-6 bg-bg-secondary rounded"></div>
					<div class="w-full h-14 bg-bg-secondary rounded"></div>
					<div class="w-full h-9 bg-bg-secondary rounded mt-auto"></div>
				</div>
			{/each}
		</div>
	{:else if displayedTopics.length === 0}
		<div class="py-16 text-center flex flex-col items-center justify-center gap-3 border border-dashed border-hairline rounded-2xl p-8">
			{#if selectedCategory === 'favorites'}
				<svg class="w-10 h-10 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
					<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
				</svg>
				<p class="text-[15px] font-medium text-text-primary">Belum ada tren favorit tersimpan</p>
				<p class="text-[13px] text-text-muted max-w-sm">
					Klik ikon bintang pada kartu topik yang menarik untuk menyimpannya di sini dan langsung muncul di Composer.
				</p>
				<button
					type="button"
					on:click={() => handleCategoryChange('all')}
					class="mt-2 px-4 py-2 rounded-xl text-[12px] font-semibold bg-accent-primary text-bg-primary hover:opacity-90"
				>
					Jelajahi Tren Sekarang
				</button>
			{:else}
				<svg class="w-10 h-10 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
					<circle cx="11" cy="11" r="8" />
					<line x1="21" y1="21" x2="16.65" y2="16.65" />
				</svg>
				<p class="text-[15px] font-medium text-text-primary">Tidak ada topik yang cocok</p>
				<p class="text-[13px] text-text-muted max-w-sm">
					Coba ubah kata kunci pencarian atau klik Analisis AI untuk memicu eksplorasi tren baru.
				</p>
				<button
					type="button"
					on:click={() => { searchQuery = ''; selectedCategory = 'all'; fetchTrends(true); }}
					class="mt-2 px-4 py-2 rounded-xl text-[12px] font-medium border border-hairline hover:bg-bg-hover"
				>
					Reset & Analisis Baru
				</button>
			{/if}
		</div>
	{:else}
		<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
			{#each displayedTopics as item (item.id || item.topic)}
				{@const favorited = isFavorited(item)}
				{@const key = (item.topic || '').trim().toLowerCase()}
				<div class="flex flex-col justify-between p-5 rounded-2xl border border-hairline bg-bg-primary hover:border-border-strong transition-all group">
					<div class="flex flex-col gap-3">
						<!-- Card Header: Badges, Tag & Favorite Star -->
						<div class="flex items-center justify-between gap-2">
							<div class="flex items-center gap-2 min-w-0">
								<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase shrink-0 {item.badge === 'HOT' ? 'bg-accent-primary text-bg-primary' : 'bg-bg-secondary text-text-primary border border-hairline'}">
									{item.badge || 'TREND'}
								</span>
								{#if item.tag}
									<span class="text-[11px] font-mono text-text-muted truncate">
										#{item.tag.replace(/^#/, '')}
									</span>
								{/if}
							</div>

							<button
								type="button"
								on:click={() => toggleFavorite(item)}
								disabled={togglingTopics[key]}
								class="p-1.5 rounded-lg border transition-colors shrink-0 {favorited ? 'border-border-strong bg-bg-secondary text-text-primary' : 'border-hairline text-text-muted hover:text-text-primary hover:bg-bg-hover'}"
								title={favorited ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
								aria-label={favorited ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
							>
								<svg class="w-4 h-4" viewBox="0 0 24 24" fill={favorited ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2">
									<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
								</svg>
							</button>
						</div>

						<!-- Topic Title -->
						<h3 class="text-[16px] font-bold tracking-tight text-text-primary leading-snug">
							{item.topic}
						</h3>

						<!-- Viral Angle (Pain Point) -->
						<div class="text-[13px] text-text-secondary leading-relaxed bg-bg-secondary/60 p-3 rounded-xl border border-hairline/60">
							<span class="font-semibold text-text-primary block text-[11px] uppercase tracking-wider mb-1 font-mono">
								Sudut Pandang Netizen:
							</span>
							{item.viral_angle}
						</div>

						<!-- Hook Example -->
						{#if item.hook_example}
							<div class="text-[12px] text-text-muted italic bg-bg-hover/30 p-2.5 rounded-lg border-l-2 border-accent-primary">
								"{item.hook_example}"
							</div>
						{/if}

						<!-- Suggested Product -->
						{#if item.suggested_product}
							<div class="flex items-center gap-1.5 text-[12px] text-text-secondary pt-1">
								<span class="text-text-muted shrink-0">Target Produk:</span>
								<span class="font-medium text-text-primary truncate">{item.suggested_product}</span>
							</div>
						{/if}
					</div>

					<!-- Card Actions: CPNT + Multi-Produk -->
					<div class="pt-4 mt-4 border-t border-hairline flex items-center gap-2">
						<button
							type="button"
							on:click={() => useTopicInComposer(item, 'cpnt')}
							class="flex-1 py-2.5 px-3 rounded-xl font-semibold text-[12px] bg-accent-primary text-bg-primary hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5"
						>
							<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M12 5v14M5 12h14" />
							</svg>
							<span>Tulis Thread</span>
						</button>

						<button
							type="button"
							on:click={() => useTopicInComposer(item, 'listicle')}
							class="py-2.5 px-3 rounded-xl font-semibold text-[12px] border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary active:scale-[0.99] transition-all shrink-0"
							title="Buka di Composer mode Rekomendasi Berantai Multi-Produk"
						>
							Multi-Produk
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
