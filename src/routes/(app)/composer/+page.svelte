<script>
	import { onMount } from 'svelte'
	import RuleSelector from '$lib/components/RuleSelector.svelte'
	import ThreadPreview from '$lib/components/ThreadPreview.svelte'
	import { accountsApi, rulesApi, aiApi, postsApi } from '$lib/api.js'

	// Form State
	let affiliateUrl = ''
	let productName = ''
	let productDescription = ''
	let promoInfo = ''
	let topic = ''
	let selectedAccountId = ''
	let selectedPresetId = ''
	let postCount = 4
	let selectedRules = ['C', 'P', 'N', 'T']
	let generateImageAi = false
	let scheduledTime = ''

	const quickTopics = [
		'🔥 Racun Shopee',
		'⚡ Drama Skincare',
		'💼 Setup WFH Minimalis',
		'💄 OOTD Budget Anak Kos',
		'🏠 Spill Kamar Estetik',
		'☕ Relatable Work Life'
	]

	// Preview & Execution State
	let posts = ['']
	let mediaUrl = ''
	let accounts = []
	let rulesPresets = []
	let isGenerating = false
	let isScheduling = false
	let successMessage = ''
	let errorMessage = ''

	$: selectedAccount = accounts.find(a => a.id === selectedAccountId) || accounts[0] || null

	onMount(async () => {
		// Read prefilled query parameters from Trending Topics explorer
		if (typeof window !== 'undefined') {
			const query = new URLSearchParams(window.location.search)
			if (query.get('topic')) topic = query.get('topic')
			if (query.get('product')) productName = query.get('product')
			if (query.get('desc')) productDescription = query.get('desc')
		}

		// Set default schedule time to 15 minutes from now in local timezone format YYYY-MM-DDTHH:MM
		const now = new Date(Date.now() + 15 * 60 * 1000)
		const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
		scheduledTime = localISO

		try {
			const [accs, rls] = await Promise.all([
				accountsApi.list(),
				rulesApi.list()
			])
			accounts = accs
			rulesPresets = rls
			if (accounts.length > 0) {
				selectedAccountId = accounts[0].id
			}
		} catch (err) {
			console.error('Failed to load initial data:', err)
		}
	})

	async function handleGenerateAI() {
		errorMessage = ''
		successMessage = ''

		if (!affiliateUrl.trim()) {
			errorMessage = 'Link Shopee Affiliate wajib diisi.'
			return
		}
		if (!productName.trim()) {
			errorMessage = 'Nama produk wajib diisi.'
			return
		}

		isGenerating = true
		try {
			// 1. Generate CPNT Copywriting
			const cpntPromise = aiApi.generateCPNT({
				affiliate_url: affiliateUrl,
				product_name: productName,
				product_description: productDescription,
				promo_info: promoInfo,
				topic: topic.trim(),
				post_count: postCount,
				selected_rules: selectedRules,
				preset_rule_id: selectedPresetId
			})

			// 2. Generate Image if toggle is active
			let imgPromise = null
			if (generateImageAi) {
				imgPromise = aiApi.generateImage({
					product_name: productName,
					prompt: `Commercial product photography of ${productName}. ${productDescription}`
				})
			}

			const [cpntRes, imgRes] = await Promise.all([
				cpntPromise,
				imgPromise
			])

			if (cpntRes && cpntRes.posts && cpntRes.posts.length > 0) {
				posts = cpntRes.posts
			}

			if (imgRes && imgRes.media_url) {
				mediaUrl = imgRes.media_url
			}

			successMessage = 'Utas berhasil di-generate! Anda bisa mengedit teks langsung di pratinjau.'
		} catch (err) {
			errorMessage = err.message || 'Gagal menghasilkan konten dengan AI.'
		} finally {
			isGenerating = false
		}
	}

	async function handleSchedule() {
		errorMessage = ''
		successMessage = ''

		if (!selectedAccountId) {
			errorMessage = 'Pilih akun Meta Threads tujuan terlebih dahulu.'
			return
		}
		if (!affiliateUrl.trim()) {
			errorMessage = 'Link Shopee Affiliate wajib diisi.'
			return
		}

		// Ensure scheduled time is valid
		let scheduleDate = new Date()
		if (scheduledTime) {
			scheduleDate = new Date(scheduledTime)
		}

		isScheduling = true
		try {
			await postsApi.create({
				threads_account_id: selectedAccountId,
				affiliate_url: affiliateUrl,
				post_count: posts.length,
				applied_rules: selectedRules,
				thread_payload: posts,
				media_url: mediaUrl || null,
				topic: topic.trim() || null,
				scheduled_at: scheduleDate.toISOString()
			})

			successMessage = 'Utas berhasil dijadwalkan masuk ke dalam antrean!'
			// Reset inputs
			affiliateUrl = ''
			productName = ''
			productDescription = ''
			promoInfo = ''
			posts = ['']
			mediaUrl = ''
		} catch (err) {
			errorMessage = err.message || 'Gagal menjadwalkan utas.'
		} finally {
			isScheduling = false
		}
	}
</script>

<svelte:head>
	<title>Composer — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-7xl mx-auto p-4 md:p-8">
	<!-- Page Header -->
	<div class="flex flex-col gap-1 mb-8">
		<h1 class="text-[20px] font-bold tracking-tight text-text-primary">Composer Utas CPNT</h1>
		<p class="text-[14px] text-text-secondary">Buat dan jadwalkan utas Shopee Affiliate dengan formula konversi CPNT ke Meta Threads</p>
	</div>

	<!-- Alert Messages -->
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

	<!-- 2-Column Editorial Grid -->
	<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
		<!-- Left Column: Input Form (7 cols) -->
		<div class="lg:col-span-7 flex flex-col gap-6">
			<!-- Product & Link Form Section -->
			<div class="p-6 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-5">
				<div class="flex items-center justify-between pb-3 border-b border-hairline">
					<span class="text-[15px] font-bold text-text-primary">1. Data Produk Shopee</span>
				</div>

				<!-- Topic / Viral Hook Angle -->
				<div class="flex flex-col gap-2 p-3.5 rounded-xl border border-hairline bg-bg-secondary/40">
					<div class="flex items-center justify-between">
						<label for="comp-topic" class="text-[13px] font-semibold text-text-primary flex items-center gap-1.5">
							<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-accent-primary text-bg-primary">
								Tren
							</span>
							<span>Topik / Sudut Pandang Viral (Opsional)</span>
						</label>
						<a href="/trends" class="text-[11px] font-medium text-text-secondary hover:text-text-primary underline">
							Jelajahi Tren &rarr;
						</a>
					</div>
					<input
						id="comp-topic"
						type="text"
						bind:value={topic}
						placeholder="Pilih cepat di bawah atau ketik topik (contoh: 'Drama Sunscreen Pilling')..."
						class="w-full bg-bg-primary border border-hairline rounded-xl px-3.5 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
					/>
					<!-- Quick Chips -->
					<div class="flex flex-wrap items-center gap-1.5 pt-1">
						{#each quickTopics as qTopic}
							<button
								type="button"
								on:click={() => topic = qTopic}
								class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors {topic === qTopic ? 'bg-accent-primary text-bg-primary font-semibold' : 'bg-bg-primary text-text-secondary border border-hairline hover:text-text-primary hover:border-border-strong'}"
							>
								{qTopic}
							</button>
						{/each}
						{#if topic}
							<button
								type="button"
								on:click={() => topic = ''}
								class="text-[11px] text-text-muted hover:text-status-danger px-1.5 py-0.5"
								title="Hapus topik"
							>
								✕ Hapus
							</button>
						{/if}
					</div>
				</div>

				<!-- Shopee Affiliate URL -->
				<div class="flex flex-col gap-1.5">
					<label for="comp-aff-url" class="text-[13px] font-medium text-text-secondary">Link Shopee Affiliate (Wajib)</label>
					<input
						id="comp-aff-url"
						type="url"
						bind:value={affiliateUrl}
						placeholder="https://shope.ee/..."
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
					/>
				</div>

				<!-- Product Name -->
				<div class="flex flex-col gap-1.5">
					<label for="comp-prod-name" class="text-[13px] font-medium text-text-secondary">Nama Produk (Wajib)</label>
					<input
						id="comp-prod-name"
						type="text"
						bind:value={productName}
						placeholder="Contoh: Sabun Cuci Muka Anti Jerawat Salicylic Acid"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
					/>
				</div>

				<!-- Product Description -->
				<div class="flex flex-col gap-1.5">
					<label for="comp-prod-desc" class="text-[13px] font-medium text-text-secondary">Deskripsi & Masalah yang Diselesaikan (Opsional)</label>
					<textarea
						id="comp-prod-desc"
						bind:value={productDescription}
						placeholder="Poin penting manfaat produk, bahan aktif, atau masalah utama yang diselesaikan..."
						rows="2"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors resize-none"
					></textarea>
				</div>

				<!-- Promo Info & Expiry -->
				<div class="flex flex-col gap-1.5">
					<label for="comp-promo-info" class="text-[13px] font-medium text-text-secondary">Info Promo & Urgensi Batas Waktu (Opsional)</label>
					<input
						id="comp-promo-info"
						type="text"
						bind:value={promoInfo}
						placeholder="Contoh: Diskon 40% dari 120rb jadi 72rb khusus malam ini sampai jam 23.59"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
					/>
				</div>
			</div>

			<!-- Target Account & Settings Section -->
			<div class="p-6 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-5">
				<div class="flex items-center justify-between pb-3 border-b border-hairline">
					<span class="text-[15px] font-bold text-text-primary">2. Akun & Jadwal Posting</span>
				</div>

				<!-- Account Target Selector -->
				<div class="flex flex-col gap-1.5">
					<label for="comp-account-select" class="text-[13px] font-medium text-text-secondary">Akun Meta Threads Tujuan</label>
					{#if accounts.length === 0}
						<div class="p-3 rounded-xl border border-hairline bg-bg-secondary text-[13px] text-text-secondary flex items-center justify-between">
							<span>Belum ada akun Threads terhubung.</span>
							<a href="/accounts" class="font-semibold text-text-primary underline">Hubungkan Akun</a>
						</div>
					{:else}
						<select
							id="comp-account-select"
							bind:value={selectedAccountId}
							class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-border-strong transition-colors"
						>
							{#each accounts as acc}
								<option value={acc.id}>@{acc.username}</option>
							{/each}
						</select>
					{/if}
				</div>

				<!-- Rule Selector Component -->
				<RuleSelector
					bind:postCount={postCount}
					bind:selectedRules={selectedRules}
					bind:selectedPresetId={selectedPresetId}
					{rulesPresets}
				/>

				<!-- Toggle AI Product Image -->
				<div class="flex items-center justify-between pt-4 border-t border-hairline">
					<div class="flex flex-col">
						<span class="text-[13px] font-semibold text-text-primary">Generate Foto Produk AI</span>
						<span class="text-[12px] text-text-muted">Hasilkan visual produk clean untuk post pertama</span>
					</div>
					<button
						type="button"
						on:click={() => generateImageAi = !generateImageAi}
						class="w-11 h-6 rounded-full transition-colors relative border border-hairline {generateImageAi ? 'bg-accent-primary' : 'bg-bg-secondary'}"
						aria-label="Toggle Generate Foto Produk AI"
					>
						<span class="w-4 h-4 rounded-full bg-bg-primary absolute top-0.5 transition-transform {generateImageAi ? 'translate-x-5' : 'translate-x-1'}"></span>
					</button>
				</div>

				<!-- Schedule Time Picker -->
				<div class="flex flex-col gap-1.5 pt-4 border-t border-hairline">
					<label for="comp-schedule-time" class="text-[13px] font-medium text-text-secondary">Waktu Publikasi Utas</label>
					<input
						id="comp-schedule-time"
						type="datetime-local"
						bind:value={scheduledTime}
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] font-mono text-text-primary focus:outline-none focus:border-border-strong transition-colors"
					/>
				</div>

				<!-- Generate with AI Action Button -->
				<button
					type="button"
					on:click={handleGenerateAI}
					disabled={isGenerating || !affiliateUrl.trim() || !productName.trim()}
					class="w-full py-3 px-5 mt-2 rounded-full font-semibold text-[14px] transition-all flex items-center justify-center gap-2 border border-hairline bg-bg-secondary text-text-primary hover:bg-bg-hover hover:border-border-strong disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{#if isGenerating}
						<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
							<path d="M12 2a10 10 0 0 1 10 10" />
						</svg>
						<span>Menghasilkan Konten Formula CPNT...</span>
					{:else}
						<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
						</svg>
						<span>Generate Utas dengan AI CPNT</span>
					{/if}
				</button>
			</div>
		</div>

		<!-- Right Column: Interactive Thread Preview (5 cols) -->
		<div class="lg:col-span-5 lg:sticky lg:top-8">
			<ThreadPreview
				bind:posts={posts}
				bind:mediaUrl={mediaUrl}
				{selectedAccount}
				{isScheduling}
				onSchedule={handleSchedule}
			/>
		</div>
	</div>
</div>
