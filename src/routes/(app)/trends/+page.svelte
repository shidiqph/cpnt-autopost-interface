<script>
	import { onMount } from 'svelte'
	import { trendsApi } from '$lib/api.js'

	let topics = []
	let isLoading = true
	let searchQuery = ''
	let selectedCategory = 'all'
	let errorMessage = ''

	const categories = [
		{ id: 'all', label: 'Semua Tren' },
		{ id: 'beauty', label: 'Beauty & Skincare' },
		{ id: 'gadget', label: 'Gadget & Setup WFH' },
		{ id: 'fashion', label: 'Fashion & OOTD' },
		{ id: 'home', label: 'Home & Living' },
		{ id: 'lifestyle', label: 'Lifestyle & Makanan' }
	]

	onMount(() => {
		fetchTrends()
	})

	async function fetchTrends() {
		isLoading = true
		errorMessage = ''
		try {
			const res = await trendsApi.list(selectedCategory, searchQuery)
			topics = res || []
		} catch (err) {
			errorMessage = err.message || 'Gagal memuat tren topik saat ini.'
		} finally {
			isLoading = false
		}
	}

	function handleCategoryChange(catId) {
		selectedCategory = catId
		fetchTrends()
	}

	function handleSearch(e) {
		e.preventDefault()
		fetchTrends()
	}

	function useTopicInComposer(item) {
		const params = new URLSearchParams()
		params.set('topic', item.topic)
		if (item.suggested_product) {
			params.set('product', item.suggested_product)
		}
		if (item.viral_angle) {
			params.set('desc', item.viral_angle)
		}
		window.location.href = `/composer?${params.toString()}`
	}
</script>

<svelte:head>
	<title>Trending Topics — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-8 flex flex-col gap-8">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-6">
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				<span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase bg-accent-primary text-bg-primary">
					Trend Hijacking
				</span>
				<span class="text-[12px] text-text-muted">Gemini 2.5 Flash Engine</span>
			</div>
			<h1 class="text-[26px] sm:text-[30px] font-bold tracking-tight text-text-primary">
				Hot & Viral Topics
			</h1>
			<p class="text-[14px] text-text-secondary max-w-2xl">
				Temukan sudut pandang viral, keluhan netizen, dan topik hangat di Meta Threads untuk ditunggangi menjadi utas promosi Shopee Affiliate berkursi tinggi.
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
					placeholder="Cari sudut pandang spesifik (contoh: 'sunscreen', 'keyboard kantor', 'outfit kuliah')..."
					class="w-full bg-bg-secondary border border-hairline rounded-xl pl-10 pr-4 py-2.5 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong focus:bg-bg-primary transition-all"
				/>
			</div>
			<button
				type="submit"
				disabled={isLoading}
				class="px-5 py-2.5 rounded-xl font-medium text-[13px] bg-accent-primary text-bg-primary hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0 flex items-center gap-2"
			>
				{#if isLoading}
					<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
						<path d="M12 2a10 10 0 0 1 10 10" />
					</svg>
					<span>Menganalisis...</span>
				{:else}
					<span>Analisis AI</span>
				{/if}
			</button>
		</form>

		<!-- Category Filter Pills -->
		<div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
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

	<!-- Error Alert -->
	{#if errorMessage}
		<div class="p-4 rounded-xl border border-status-danger/40 bg-status-danger/10 text-status-danger text-[13px]">
			{errorMessage}
		</div>
	{/if}

	<!-- Content Grid -->
	{#if isLoading}
		<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
			{#each Array(6) as _}
				<div class="p-5 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-3 animate-pulse">
					<div class="w-16 h-5 bg-bg-secondary rounded"></div>
					<div class="w-3/4 h-6 bg-bg-secondary rounded"></div>
					<div class="w-full h-12 bg-bg-secondary rounded"></div>
					<div class="w-full h-9 bg-bg-secondary rounded mt-auto"></div>
				</div>
			{/each}
		</div>
	{:else if topics.length === 0}
		<div class="py-16 text-center flex flex-col items-center justify-center gap-3 border border-dashed border-hairline rounded-2xl p-8">
			<svg class="w-10 h-10 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
				<circle cx="11" cy="11" r="8" />
				<line x1="21" y1="21" x2="16.65" y2="16.65" />
			</svg>
			<p class="text-[15px] font-medium text-text-primary">Tidak ada topik yang cocok</p>
			<p class="text-[13px] text-text-muted max-w-sm">
				Coba ubah kata kunci pencarian atau pilih kategori lain untuk memicu eksplorasi tren.
			</p>
			<button
				type="button"
				on:click={() => { searchQuery = ''; selectedCategory = 'all'; fetchTrends(); }}
				class="mt-2 px-4 py-2 rounded-xl text-[12px] font-medium border border-hairline hover:bg-bg-hover"
			>
				Reset Pencarian
			</button>
		</div>
	{:else}
		<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
			{#each topics as item (item.id || item.topic)}
				<div class="flex flex-col justify-between p-5 rounded-2xl border border-hairline bg-bg-primary hover:border-border-strong transition-all group">
					<div class="flex flex-col gap-3">
						<!-- Card Header: Badges & Tag -->
						<div class="flex items-center justify-between gap-2">
							<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase {item.badge === 'HOT' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : item.badge === 'VIRAL' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-neutral-500/10 text-text-secondary border border-hairline'}">
								{item.badge || 'TREND'}
							</span>
							{#if item.tag}
								<span class="text-[11px] font-mono text-text-muted">
									#{item.tag.replace(/^#/, '')}
								</span>
							{/if}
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

						<!-- Hook Example (Post C Preview) -->
						{#if item.hook_example}
							<div class="text-[12px] text-text-muted italic bg-bg-hover/30 p-2.5 rounded-lg border-l-2 border-accent-primary">
								"{item.hook_example}"
							</div>
						{/if}

						<!-- Suggested Product -->
						{#if item.suggested_product}
							<div class="flex items-center gap-1.5 text-[12px] text-text-secondary pt-1">
								<span class="text-text-muted">Target Produk:</span>
								<span class="font-medium text-text-primary truncate">{item.suggested_product}</span>
							</div>
						{/if}
					</div>

					<!-- Card Action -->
					<div class="pt-5 mt-4 border-t border-hairline">
						<button
							type="button"
							on:click={() => useTopicInComposer(item)}
							class="w-full py-2.5 px-4 rounded-xl font-semibold text-[13px] bg-accent-primary text-bg-primary hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
						>
							<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M12 5v14M5 12h14" />
							</svg>
							<span>Tulis Thread dari Topik Ini</span>
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
