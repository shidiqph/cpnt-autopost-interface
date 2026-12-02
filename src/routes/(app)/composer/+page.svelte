<script>
	import { onMount } from 'svelte'
	import RuleSelector from '$lib/components/RuleSelector.svelte'
	import ThreadPreview from '$lib/components/ThreadPreview.svelte'
	import { accountsApi, rulesApi, aiApi, postsApi, shopeeApi, mediaApi, trendsApi } from '$lib/api.js'

	// Extraction & Upload State
	let isExtractingSingle = false
	let extractingIndex = -1
	let fileInputRef = null
	let isUploadingImage = false

	// Mode State: 'cpnt' (1 Produk) | 'listicle' (Multi-Produk Berantai) | 'bulk' (Bulk Import Auto-Slot)
	let mode = 'cpnt'

	// Voice Persona State
	const personaOptions = [
		{ id: 'gen_z', label: 'Santai Gaul Gen Z', desc: 'Slang organik anak muda, no-cap, relatable, ekspresif, anti-kaku' },
		{ id: 'expert', label: 'Kurator / Edukator Ahli', desc: 'Fokus spesifikasi/kandungan aktif, edukasi objektif & berbasis data' },
		{ id: 'budget_hunter', label: 'Hemat Cerdas / Budget Hunter', desc: 'Perbandingan harga, spill diskon & voucher promo, value for money' },
		{ id: 'storyteller', label: 'Storyteller POV Personal', desc: 'Cerita masalah sebelum vs sesudah, pengalaman personal relate' },
		{ id: 'custom', label: 'Kustom Persona...', desc: 'Ketik persona instruksi bebas (contoh: Dokter Tirta, Ade Setiawan)' }
	]
	let selectedPersona = 'gen_z'
	let customPersona = ''

	// Hook A/B Test State
	let hookVariants = []
	let isGeneratingHooks = false
	let selectedHook = ''

	// Smart Auto-Slot State
	let isLoadingSlot = false
	let autoSlotFormatted = ''

	// Bulk Import State
	let bulkLinksText = ''
	let isBulkScheduling = false
	let bulkProgressText = ''

	$: parsedBulkLinks = bulkLinksText
		.split('\n')
		.map(l => l.trim())
		.filter(l => l.startsWith('http://') || l.startsWith('https://'))

	// Common State
	let topic = ''
	let topicDescription = ''
	let selectedAccountId = ''
	$: selectedAccount = accounts.find(a => a.id === selectedAccountId)
	let generateImageAi = false
	let scheduledTime = ''

	// Tone / Gaya Bahasa
	const tonePresets = [
		'Santai Gaul Gen Z',
		'Storytelling Curhat',
		'Informatif & To-The-Point',
		'Spill Racun FOMO'
	]
	let selectedTone = 'Santai Gaul Gen Z'
	let customTone = ''

	const quickTopics = [
		'🔥 Racun Shopee',
		'⚡ Drama Skincare',
		'💼 Setup WFH Minimalis',
		'💄 OOTD Budget Anak Kos',
		'🏠 Spill Kamar Estetik',
		'☕ Relatable Work Life'
	]

	// Single Product (CPNT Mode) State
	let affiliateUrl = ''
	let productName = ''
	let productDescription = ''
	let promoInfo = ''
	let postCount = 4
	let selectedRules = ['C', 'P', 'N', 'T']
	let selectedPresetId = ''

	// Multi-Product (Listicle Mode) State
	let products = [
		{ productName: '', affiliateUrl: '', keyPoint: '' },
		{ productName: '', affiliateUrl: '', keyPoint: '' }
	]

	function addProductItem() {
		if (products.length < 6) {
			products = [...products, { productName: '', affiliateUrl: '', keyPoint: '' }]
		}
	}

	function removeProductItem(index) {
		if (products.length > 1) {
			products = products.filter((_, i) => i !== index)
		}
	}

	async function handleExtractSingle() {
		if (!affiliateUrl.trim()) return
		isExtractingSingle = true
		errorMessage = ''
		try {
			const data = await shopeeApi.extract(affiliateUrl.trim())
			if (data.product_name) productName = data.product_name
			if (data.key_point) productDescription = data.key_point
			if (data.promo_info) promoInfo = data.promo_info
			successMessage = 'Informasi produk berhasil diambil dari Shopee!'
		} catch (err) {
			errorMessage = err.message || 'Gagal mengambil data dari link Shopee.'
		} finally {
			isExtractingSingle = false
		}
	}

	async function handleExtractProduct(idx) {
		const item = products[idx]
		if (!item || !item.affiliateUrl.trim()) return
		extractingIndex = idx
		errorMessage = ''
		try {
			const data = await shopeeApi.extract(item.affiliateUrl.trim())
			if (data.product_name) products[idx].productName = data.product_name
			if (data.key_point) products[idx].keyPoint = data.key_point
			products = [...products]
			successMessage = `Informasi produk #${idx + 1} berhasil diambil!`
		} catch (err) {
			errorMessage = err.message || 'Gagal mengambil data produk Shopee.'
		} finally {
			extractingIndex = -1
		}
	}

	async function handleUploadPostImage(index, file) {
		if (!file) return

		if (!['image/jpeg', 'image/png'].includes(file.type)) {
			const msg = 'Format gambar harus JPG atau PNG agar kompatibel dengan Meta Threads.'
			errorMessage = msg
			showToast('error', 'Format Gambar Tidak Didukung', msg)
			return
		}
		if (file.size > 4 * 1024 * 1024) {
			const msg = 'Ukuran file gambar maksimal 4MB.'
			errorMessage = msg
			showToast('error', 'Ukuran Gambar Terlalu Besar', msg)
			return
		}

		isUploadingImage = index === 0
		uploadingImageIndex = index
		errorMessage = ''
		try {
			const previousUrl = mediaUrls[index] || ''
			const res = await mediaApi.upload(file)
			const next = Array.from({ length: Math.max(posts.length, index + 1) }, (_, idx) => mediaUrls[idx] || '')
			next[index] = res.media_url
			mediaUrls = next
			if (index === 0) {
				mediaUrl = res.media_url
				generateImageAi = false
			}
			// Clean up replaced blob from storage in background
			if (previousUrl) {
				mediaApi.delete(previousUrl).catch(() => {})
			}
			const msg = `Foto untuk Utas ${index + 1} berhasil diunggah!`
			successMessage = msg
			showToast('success', 'Gambar Terpasang', msg)
		} catch (err) {
			const msg = err.message || 'Gagal mengunggah gambar.'
			errorMessage = msg
			showToast('error', 'Gagal Unggah Gambar', msg)
		} finally {
			isUploadingImage = false
			uploadingImageIndex = -1
			if (fileInputRef) fileInputRef.value = ''
		}
	}

	function handleRemovePostImage(index) {
		const removedUrl = mediaUrls[index] || ''
		const next = Array.from({ length: Math.max(posts.length, index + 1) }, (_, idx) => mediaUrls[idx] || '')
		next[index] = ''
		mediaUrls = next
		if (index === 0) {
			mediaUrl = ''
		}
		if (removedUrl) {
			mediaApi.delete(removedUrl).catch(() => {})
		}
	}

	async function handleFileUpload(e) {
		const file = e.target.files?.[0]
		await handleUploadPostImage(0, file)
	}

	// Preview & Execution State
	let posts = ['']
	let mediaUrl = ''
	let mediaUrls = ['']
	let uploadingImageIndex = -1
	let accounts = []
	let rulesPresets = []
	let favoriteTrends = []
	let isGenerating = false
	let regeneratingIndex = -1
	let isScheduling = false
	let successMessage = ''
	let errorMessage = ''
	let toast = null
	let toastTimer = null

	$: if (mediaUrls.length < posts.length) {
		mediaUrls = [...mediaUrls, ...Array(posts.length - mediaUrls.length).fill('')]
	}

	$: postLabels = mode === 'listicle'
		? posts.map((_, i) => (i === 0 ? 'Utas 1 · Hook' : `Utas ${i + 1} · Produk ${i}`))
		: posts.map((_, i) => `Utas ${i + 1} · ${selectedRules[i] || ['C', 'P', 'N', 'T'][i % 4]}`)

	function showToast(type, title, message, actionUrl = '', actionText = '') {
		if (toastTimer) clearTimeout(toastTimer)
		toast = { type, title, message, actionUrl, actionText }
		toastTimer = setTimeout(() => {
			toast = null
		}, type === 'error' ? 8000 : 6000)
	}

	function closeToast() {
		if (toastTimer) clearTimeout(toastTimer)
		toast = null
	}

	$: selectedAccount = accounts.find(a => a.id === selectedAccountId) || accounts[0] || null

	onMount(async () => {
		// Read prefilled query parameters from Trending Topics explorer
		if (typeof window !== 'undefined') {
			const query = new URLSearchParams(window.location.search)
			if (query.get('topic')) topic = query.get('topic')
			if (query.get('product')) productName = query.get('product')
			if (query.get('desc')) {
				productDescription = query.get('desc')
				topicDescription = query.get('desc')
			}
			if (query.get('mode') === 'listicle') mode = 'listicle'
		}

		// Set default schedule time to 15 minutes from now in local timezone format YYYY-MM-DDTHH:MM
		const now = new Date(Date.now() + 15 * 60 * 1000)
		const localISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
		scheduledTime = localISO

		try {
			const [accs, rls, favs] = await Promise.all([
				accountsApi.list(),
				rulesApi.list(),
				trendsApi.listFavorites().catch(() => [])
			])
			accounts = accs
			rulesPresets = rls
			favoriteTrends = favs || []
			if (accounts.length > 0) {
				selectedAccountId = accounts[0].id
			}
		} catch (err) {
			console.error('Failed to load initial data:', err)
		}
	})

	function applyFavoriteTrend(fav) {
		if (!fav) return
		topic = fav.tag || fav.topic
		if (mode === 'listicle') {
			topicDescription = fav.viral_angle ? `${fav.topic} — ${fav.viral_angle}` : fav.topic
			showToast('success', 'Tren Favorit Diterapkan', `Topik "${fav.topic}" diisikan ke base cerita Utas 1.`)
		} else {
			if (fav.suggested_product) productName = fav.suggested_product
			if (fav.viral_angle) productDescription = fav.viral_angle
			showToast('success', 'Tren Favorit Diterapkan', `Topik & sudut pandang "${fav.topic}" diisikan ke formulir CPNT.`)
		}
	}

	async function handleGenerateHooks() {
		errorMessage = ''
		const validTopicDesc = topicDescription.trim() || productDescription.trim() || topic.trim()
		if (!validTopicDesc && !productName.trim()) {
			errorMessage = 'Masukkan minimal Topik / Deskripsi atau Nama Produk untuk membuat variasi hook.'
			return
		}
		isGeneratingHooks = true
		try {
			const res = await aiApi.generateHooks({
				mode,
				topic: topic.trim(),
				topic_description: topicDescription.trim() || productDescription.trim(),
				product_name: productName.trim(),
				product_description: productDescription.trim(),
				persona: selectedPersona,
				custom_persona: customPersona.trim()
			})
			hookVariants = res.variants || []
			if (hookVariants.length > 0) {
				selectedHook = hookVariants[0].hook
			}
		} catch (err) {
			errorMessage = err.message || 'Gagal menghasilkan variasi hook.'
		} finally {
			isGeneratingHooks = false
		}
	}

	async function handleApplyNextSlot() {
		if (!selectedAccountId) {
			errorMessage = 'Pilih akun Threads tujuan terlebih dahulu.'
			return
		}
		isLoadingSlot = true
		try {
			const res = await postsApi.nextSlots(selectedAccountId, 1)
			if (res.slots && res.slots.length > 0) {
				const s = res.slots[0]
				const d = new Date(s.time)
				const localISO = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
				scheduledTime = localISO
				autoSlotFormatted = s.formatted
				successMessage = `Slot otomatis terpasang: ${s.formatted}`
			}
		} catch (err) {
			console.error('Failed to get next slot:', err)
		} finally {
			isLoadingSlot = false
		}
	}

	async function handleBulkSchedule() {
		if (parsedBulkLinks.length === 0) {
			const msg = 'Masukkan minimal 1 link Shopee valid (diawali http:// atau https://).'
			errorMessage = msg
			showToast('error', 'Link Shopee Tidak Valid', msg)
			return
		}
		if (!selectedAccountId) {
			const msg = 'Pilih akun Meta Threads tujuan terlebih dahulu.'
			errorMessage = msg
			showToast('error', 'Akun Threads Belum Dipilih', msg)
			return
		}
		isBulkScheduling = true
		errorMessage = ''
		successMessage = ''
		bulkProgressText = `Sedang memproses & menjadwalkan ${parsedBulkLinks.length} produk ke antrean...`

		try {
			const items = parsedBulkLinks.map(url => ({ url }))
			const res = await postsApi.bulkSchedule({
				threads_account_id: selectedAccountId,
				persona: selectedPersona,
				custom_persona: customPersona.trim(),
				topic: topic.trim(),
				items
			})
			const msg = res.message || `Berhasil menjadwalkan ${res.scheduled} postingan!`
			successMessage = msg
			showToast(
				'success',
				'Jadwal Massal Berhasil!',
				`${res.scheduled} postingan telah otomatis dibuat dan disebar ke slot waktu prima tanpa bentrok.`,
				'/queue',
				'Buka Antrean Postingan →'
			)
			bulkLinksText = ''
		} catch (err) {
			const errMsg = err.message || 'Gagal memproses bulk scheduling.'
			errorMessage = errMsg
			showToast('error', 'Gagal Jadwal Massal', errMsg)
		} finally {
			isBulkScheduling = false
			bulkProgressText = ''
		}
	}

	async function handleGenerateAI() {
		errorMessage = ''
		successMessage = ''

		const effectiveTone = customTone.trim() || selectedTone

		if (mode === 'cpnt') {
			if (!affiliateUrl.trim()) {
				errorMessage = 'Link Shopee Affiliate wajib diisi.'
				return
			}
			if (!productName.trim()) {
				errorMessage = 'Nama produk wajib diisi.'
				return
			}
		} else {
			// Listicle Mode validation
			if (!topicDescription.trim()) {
				errorMessage = 'Deskripsi topik utama wajib diisi sebagai dasar cerita Post 1.'
				return
			}
			const filledProducts = products.filter(p => p.productName.trim() && p.affiliateUrl.trim())
			if (filledProducts.length === 0) {
				errorMessage = 'Minimal 1 produk harus diisi lengkap (Nama Produk & Link Shopee).'
				return
			}
		}

		isGenerating = true
		try {
			let payload = {}
			let mainProductName = productName

			if (mode === 'cpnt') {
				payload = {
					mode: 'cpnt',
					affiliate_url: affiliateUrl.trim(),
					product_name: productName.trim(),
					product_description: productDescription.trim(),
					promo_info: promoInfo.trim(),
					topic: topic.trim(),
					tone: effectiveTone,
					persona: selectedPersona,
					custom_persona: customPersona.trim(),
					selected_hook: selectedHook.trim(),
					post_count: postCount,
					selected_rules: selectedRules,
					preset_rule_id: selectedPresetId
				}
			} else {
				const validProducts = products
					.filter(p => p.productName.trim() && p.affiliateUrl.trim())
					.map(p => ({
						product_name: p.productName.trim(),
						affiliate_url: p.affiliateUrl.trim(),
						key_point: p.keyPoint.trim()
					}))

				mainProductName = validProducts[0]?.product_name || topic || 'Kompilasi Produk'
				payload = {
					mode: 'listicle',
					affiliate_url: validProducts[0]?.affiliate_url || '',
					product_name: mainProductName,
					topic: topic.trim(),
					topic_description: topicDescription.trim(),
					tone: effectiveTone,
					persona: selectedPersona,
					custom_persona: customPersona.trim(),
					selected_hook: selectedHook.trim(),
					products: validProducts
				}
			}

			// 1. Generate Copywriting
			const copyPromise = aiApi.generateCPNT(payload)

			// 2. Generate Image if toggle is active
			let imgPromise = null
			if (generateImageAi) {
				const imgPrompt = mode === 'listicle'
					? `Aesthetic minimalist flatlay photography representing ${topicDescription || topic || 'curated lifestyle products'}`
					: `Commercial product photography of ${mainProductName}. ${productDescription}`

				imgPromise = aiApi.generateImage({
					product_name: mainProductName,
					prompt: imgPrompt
				})
			}

			const [copyRes, imgRes] = await Promise.all([
				copyPromise,
				imgPromise
			])

			if (copyRes && copyRes.posts && copyRes.posts.length > 0) {
				posts = copyRes.posts
				mediaUrls = Array.from({ length: copyRes.posts.length }, (_, idx) => mediaUrls[idx] || '')
			}

			if (imgRes && imgRes.media_url) {
				mediaUrl = imgRes.media_url
				const next = Array.from({ length: Math.max(posts.length, 1) }, (_, idx) => mediaUrls[idx] || '')
				next[0] = imgRes.media_url
				mediaUrls = next
			}

			successMessage = 'Utas berhasil di-generate! Anda bisa mengedit teks langsung di panel pratinjau.'
		} catch (err) {
			errorMessage = err.message || 'Gagal menghasilkan konten dengan AI.'
		} finally {
			isGenerating = false
		}
	}

	async function handleRegenerateSinglePost(index) {
		if (regeneratingIndex !== -1 || isGenerating) return
		errorMessage = ''
		successMessage = ''

		const effectiveTone = customTone.trim() || selectedTone

		if (mode === 'cpnt') {
			if (!productName.trim() || !affiliateUrl.trim()) {
				const msg = 'Isi Nama Produk dan Link Shopee Affiliate terlebih dahulu untuk generate ulang utas.'
				errorMessage = msg
				showToast('error', 'Data Produk Belum Lengkap', msg)
				return
			}
		} else {
			if (index === 0 && !topicDescription.trim() && !topic.trim()) {
				const msg = 'Isi Deskripsi Topik Utama terlebih dahulu untuk generate ulang Hook Utas 1.'
				errorMessage = msg
				showToast('error', 'Topik Belum Diisi', msg)
				return
			}
		}

		regeneratingIndex = index
		try {
			const validProducts = products
				.filter(p => p.productName.trim() && p.affiliateUrl.trim())
				.map(p => ({
					product_name: p.productName.trim(),
					affiliate_url: p.affiliateUrl.trim(),
					key_point: p.keyPoint.trim()
				}))

			const payload = {
				mode: mode === 'listicle' ? 'listicle' : 'cpnt',
				target_index: index,
				current_posts: posts,
				target_rule: mode === 'cpnt' ? (selectedRules[index] || ['C', 'P', 'N', 'T'][index % 4]) : '',
				affiliate_url: affiliateUrl.trim(),
				product_name: productName.trim(),
				product_description: productDescription.trim(),
				topic_description: topicDescription.trim(),
				promo_info: promoInfo.trim(),
				topic: topic.trim(),
				tone: effectiveTone,
				persona: selectedPersona,
				custom_persona: customPersona.trim(),
				preset_rule_id: selectedPresetId,
				products: mode === 'listicle' ? validProducts : []
			}

			const res = await aiApi.regeneratePost(payload)
			if (res && typeof res.post === 'string') {
				posts = posts.map((p, idx) => (idx === index ? res.post : p))
				const msg = `Utas ${index + 1} berhasil di-generate ulang!`
				successMessage = msg
				showToast('success', 'Generate Ulang Berhasil', msg)
			}
		} catch (err) {
			const msg = err.message || `Gagal generate ulang Utas ${index + 1}.`
			errorMessage = msg
			showToast('error', 'Gagal Generate Ulang', msg)
		} finally {
			regeneratingIndex = -1
		}
	}

	async function handleSchedule() {
		errorMessage = ''
		successMessage = ''

		if (!selectedAccountId) {
			const msg = 'Pilih akun Meta Threads tujuan terlebih dahulu.'
			errorMessage = msg
			showToast('error', 'Gagal Menjadwalkan Utas', msg)
			return
		}

		let mainAffiliateUrl = ''
		if (mode === 'cpnt') {
			if (!affiliateUrl.trim()) {
				const msg = 'Link Shopee Affiliate wajib diisi.'
				errorMessage = msg
				showToast('error', 'Gagal Menjadwalkan Utas', msg)
				return
			}
			mainAffiliateUrl = affiliateUrl.trim()
		} else {
			const valid = products.find(p => p.affiliateUrl.trim())
			if (!valid) {
				const msg = 'Minimal harus ada 1 link Shopee Affiliate produk.'
				errorMessage = msg
				showToast('error', 'Gagal Menjadwalkan Utas', msg)
				return
			}
			mainAffiliateUrl = valid.affiliateUrl.trim()
		}

		if (posts.every(p => !p.trim())) {
			const msg = 'Konten utas tidak boleh kosong. Tulis atau generate teks terlebih dahulu.'
			errorMessage = msg
			showToast('error', 'Konten Masih Kosong', msg)
			return
		}

		// Ensure scheduled time is valid
		let scheduleDate = new Date()
		if (scheduledTime) {
			scheduleDate = new Date(scheduledTime)
		}

		isScheduling = true
		try {
			const alignedMediaUrls = posts.map((_, idx) => mediaUrls[idx] || '')
			await postsApi.create({
				threads_account_id: selectedAccountId,
				affiliate_url: mainAffiliateUrl,
				post_count: posts.length,
				applied_rules: mode === 'cpnt' ? selectedRules : ['Listicle'],
				thread_payload: posts,
				media_url: alignedMediaUrls[0] || null,
				media_urls: alignedMediaUrls,
				topic: topic.trim() || null,
				scheduled_at: scheduleDate.toISOString()
			})

			const msg = 'Utas berhasil dijadwalkan masuk ke antrean!'
			successMessage = msg
			showToast(
				'success',
				'Utas Berhasil Dijadwalkan!',
				`Postingan telah masuk antrean untuk akun @${selectedAccount?.username || 'Threads'} dan akan terbit sesuai jadwal.`,
				'/queue',
				'Buka Antrean Postingan →'
			)

			// Reset inputs
			affiliateUrl = ''
			productName = ''
			productDescription = ''
			promoInfo = ''
			products = [
				{ productName: '', affiliateUrl: '', keyPoint: '' },
				{ productName: '', affiliateUrl: '', keyPoint: '' }
			]
			posts = ['']
			mediaUrl = ''
			mediaUrls = ['']
			selectedHook = ''
		} catch (err) {
			const errMsg = err.message || 'Gagal menjadwalkan utas ke antrean.'
			errorMessage = errMsg
			showToast('error', 'Gagal Menjadwalkan Utas', errMsg)
		} finally {
			isScheduling = false
		}
	}
</script>

<svelte:head>
	<title>Composer — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-7xl mx-auto p-4 md:p-8 relative">
	<!-- Floating Toast Notification -->
	{#if toast}
		<aside
			class="fixed top-6 right-6 z-50 max-w-sm sm:max-w-md w-full bg-bg-primary border border-border-strong rounded-2xl shadow-2xl p-4 flex items-start gap-3.5 transition-all"
			role="status"
			aria-live="polite"
		>
			<div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border {toast.type === 'success' ? 'bg-bg-secondary text-text-primary border-border-strong' : 'bg-status-danger/10 text-status-danger border-status-danger/30'}">
				{#if toast.type === 'success'}
					<svg class="w-5 h-5 text-text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
						<polyline points="20 6 9 17 4 12" />
					</svg>
				{:else}
					<svg class="w-5 h-5 text-status-danger" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
						<circle cx="12" cy="12" r="10" />
						<line x1="12" y1="8" x2="12" y2="12" />
						<line x1="12" y1="16" x2="12.01" y2="16" />
					</svg>
				{/if}
			</div>

			<div class="flex-1 min-w-0 flex flex-col gap-1">
				<div class="flex items-center justify-between">
					<span class="text-[14px] font-bold text-text-primary">{toast.title}</span>
					<button
						type="button"
						on:click={closeToast}
						class="text-text-muted hover:text-text-primary p-1 rounded-lg transition-colors"
						aria-label="Tutup notifikasi"
					>
						<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<line x1="18" y1="6" x2="6" y2="18" />
							<line x1="6" y1="6" x2="18" y2="18" />
						</svg>
					</button>
				</div>
				<p class="text-[12px] text-text-secondary leading-relaxed break-words">
					{toast.message}
				</p>
				{#if toast.actionUrl}
					<div class="pt-2">
						<a
							href={toast.actionUrl}
							class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-secondary hover:bg-bg-hover text-text-primary font-semibold text-[12px] border border-hairline transition-colors"
						>
							<span>{toast.actionText || 'Lihat Antrean'}</span>
						</a>
					</div>
				{/if}
			</div>
		</aside>
	{/if}

	<!-- Page Header -->
	<div class="flex flex-col gap-1 mb-6">
		<h1 class="text-[24px] font-bold tracking-tight text-text-primary">Composer Utas Threads</h1>
		<p class="text-[14px] text-text-secondary">Rancang dan jadwalkan utas promosi Shopee Affiliate ke Meta Threads secara otomatis</p>
	</div>

	<!-- Mode Selector / Jenis Post Bar -->
	<div class="mb-8">
		<div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 p-1.5 bg-bg-secondary rounded-2xl border border-hairline">
			<!-- Mode 1: Single CPNT -->
			<button
				type="button"
				on:click={() => mode = 'cpnt'}
				class="flex flex-col gap-1.5 p-3.5 rounded-xl text-left transition-all relative border {mode === 'cpnt' ? 'bg-bg-primary border-border-strong shadow-sm ring-1 ring-border-strong' : 'bg-transparent border-transparent hover:bg-bg-primary/40'}"
			>
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<div class="w-7 h-7 rounded-lg flex items-center justify-center border {mode === 'cpnt' ? 'bg-bg-secondary text-text-primary border-border-strong' : 'bg-bg-secondary/60 text-text-secondary border-hairline'}">
							<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M12 20h9"/>
								<path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
							</svg>
						</div>
						<div class="flex flex-col">
							<span class="text-[13px] font-bold text-text-primary">Single Produk</span>
							<span class="text-[10px] font-mono uppercase text-text-muted">Formula CPNT</span>
						</div>
					</div>
					{#if mode === 'cpnt'}
						<span class="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-text-primary bg-bg-secondary px-2 py-0.5 rounded-md border border-hairline">
							<span class="w-1.5 h-1.5 rounded-full bg-accent-primary"></span>
							Aktif
						</span>
					{/if}
				</div>
				<p class="text-[11px] text-text-muted leading-relaxed pt-0.5">
					1 Produk utama dengan alur Cerita (C), Masalah (P), Otoritas (N), dan Link Penjualan (T).
				</p>
			</button>

			<!-- Mode 2: Listicle -->
			<button
				type="button"
				on:click={() => mode = 'listicle'}
				class="flex flex-col gap-1.5 p-3.5 rounded-xl text-left transition-all relative border {mode === 'listicle' ? 'bg-bg-primary border-border-strong shadow-sm ring-1 ring-border-strong' : 'bg-transparent border-transparent hover:bg-bg-primary/40'}"
			>
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<div class="w-7 h-7 rounded-lg flex items-center justify-center border {mode === 'listicle' ? 'bg-bg-secondary text-text-primary border-border-strong' : 'bg-bg-secondary/60 text-text-secondary border-hairline'}">
							<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<line x1="8" y1="6" x2="21" y2="6"/>
								<line x1="8" y1="12" x2="21" y2="12"/>
								<line x1="8" y1="18" x2="21" y2="18"/>
								<line x1="3" y1="6" x2="3.01" y2="6"/>
								<line x1="3" y1="12" x2="3.01" y2="12"/>
								<line x1="3" y1="18" x2="3.01" y2="18"/>
							</svg>
						</div>
						<div class="flex flex-col">
							<span class="text-[13px] font-bold text-text-primary">Rekomendasi Berantai</span>
							<span class="text-[10px] font-mono uppercase text-text-muted">Multi-Produk Utas</span>
						</div>
					</div>
					{#if mode === 'listicle'}
						<span class="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-text-primary bg-bg-secondary px-2 py-0.5 rounded-md border border-hairline">
							<span class="w-1.5 h-1.5 rounded-full bg-accent-primary"></span>
							Aktif
						</span>
					{/if}
				</div>
				<p class="text-[11px] text-text-muted leading-relaxed pt-0.5">
					Utas 1 Hook Kurasi (diakhiri 👇) diikuti 1 balasan terpisah untuk setiap produk & link Shopee.
				</p>
			</button>

			<!-- Mode 3: Bulk Autopilot -->
			<button
				type="button"
				on:click={() => mode = 'bulk'}
				class="flex flex-col gap-1.5 p-3.5 rounded-xl text-left transition-all relative border {mode === 'bulk' ? 'bg-bg-primary border-border-strong shadow-sm ring-1 ring-border-strong' : 'bg-transparent border-transparent hover:bg-bg-primary/40'}"
			>
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<div class="w-7 h-7 rounded-lg flex items-center justify-center border {mode === 'bulk' ? 'bg-bg-secondary text-text-primary border-border-strong' : 'bg-bg-secondary/60 text-text-secondary border-hairline'}">
							<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
							</svg>
						</div>
						<div class="flex flex-col">
							<div class="flex items-center gap-1.5">
								<span class="text-[13px] font-bold text-text-primary">Bulk Import</span>
								<span class="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase bg-accent-primary text-bg-primary">
									Autopilot
								</span>
							</div>
							<span class="text-[10px] font-mono uppercase text-text-muted">Jadwal Otomatis</span>
						</div>
					</div>
					{#if mode === 'bulk'}
						<span class="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-text-primary bg-bg-secondary px-2 py-0.5 rounded-md border border-hairline">
							<span class="w-1.5 h-1.5 rounded-full bg-accent-primary"></span>
							Aktif
						</span>
					{/if}
				</div>
				<p class="text-[11px] text-text-muted leading-relaxed pt-0.5">
					Tempel daftar banyak link sekaligus, AI menyusun utas & menyebarkannya ke slot jam prima.
				</p>
			</button>
		</div>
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
			<!-- Section 1: Product & Hook Data -->
			<div class="p-6 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-5">
				<div class="flex items-center justify-between pb-3 border-b border-hairline">
					<span class="text-[15px] font-bold text-text-primary">
						{mode === 'cpnt' ? '1. Data Produk Shopee' : (mode === 'listicle' ? '1. Topik & Daftar Produk Kompilasi' : '1. Bulk Import Link Shopee')}
					</span>
					<span class="text-[12px] font-mono text-text-muted">
						{mode === 'cpnt' ? 'Mode Single Story' : (mode === 'listicle' ? `Mode Listicle (${products.length} Produk)` : 'Mode Bulk Autopilot')}
					</span>
				</div>

				<!-- Topic / Tag Section -->
				<div class="flex flex-col gap-2 p-3.5 rounded-xl border border-hairline bg-bg-secondary/40">
					<div class="flex items-center justify-between">
						<label for="comp-topic" class="text-[13px] font-semibold text-text-primary flex items-center gap-1.5">
							<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-accent-primary text-bg-primary">
								{mode === 'listicle' ? 'Tag' : 'Tren'}
							</span>
							<span>{mode === 'listicle' ? 'Topik / Tag Threads' : 'Topik / Sudut Pandang Tren (Opsional)'}</span>
						</label>
						<a href="/trends" class="text-[11px] font-medium text-text-secondary hover:text-text-primary underline">
							Jelajahi Tren &rarr;
						</a>
					</div>
					<input
						id="comp-topic"
						type="text"
						bind:value={topic}
						placeholder={mode === 'listicle' ? 'Contoh: Racun Skincare, Skincare Cowok, Setup WFH...' : 'Pilih cepat di bawah atau ketik topik (contoh: Drama Sunscreen Pilling)...'}
						class="w-full bg-bg-primary border border-hairline rounded-xl px-3.5 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
					/>
					<!-- Quick Chips -->
					<div class="flex flex-wrap items-center gap-1.5 pt-1">
						{#each quickTopics as qTopic}
							{@const cleanName = qTopic.replace(/^[^\s]+\s*/, '')}
							<button
								type="button"
								on:click={() => topic = cleanName}
								class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors {topic === cleanName || topic === qTopic ? 'bg-accent-primary text-bg-primary font-semibold' : 'bg-bg-primary text-text-secondary border border-hairline hover:text-text-primary hover:border-border-strong'}"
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

					<!-- Favorite Trends Shortcut Chips -->
					{#if favoriteTrends.length > 0}
						<div class="flex flex-col gap-1.5 pt-2 mt-1 border-t border-hairline">
							<div class="flex items-center justify-between">
								<span class="text-[11px] font-semibold text-text-secondary flex items-center gap-1">
									<svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
										<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
									</svg>
									<span>Tren Favorit Saya (1-Klik Pakai)</span>
								</span>
								<a href="/trends" class="text-[10px] text-text-muted hover:text-text-primary underline">Kelola</a>
							</div>
							<div class="flex flex-wrap items-center gap-1.5">
								{#each favoriteTrends as fav (fav.id)}
									<button
										type="button"
										on:click={() => applyFavoriteTrend(fav)}
										class="px-2.5 py-1 rounded-full text-[11px] font-medium bg-bg-primary text-text-primary border border-border-strong/50 hover:border-border-strong hover:bg-bg-hover transition-colors max-w-[240px] truncate"
										title={`${fav.topic}${fav.viral_angle ? ' — ' + fav.viral_angle : ''}`}
									>
										★ {fav.topic}
									</button>
								{/each}
							</div>
						</div>
					{/if}
					{#if mode === 'listicle'}
						<span class="text-[11px] text-text-muted">
							Topik ini disematkan sebagai <strong>topic_tag</strong> pada postingan Threads Anda.
						</span>
					{/if}
				</div>

				{#if mode === 'listicle'}
					<!-- Deskripsi Topik Utama (Base Cerita Post 1) -->
					<div class="flex flex-col gap-2 p-3.5 rounded-xl border border-hairline bg-bg-secondary/40">
						<div class="flex items-center justify-between">
							<label for="comp-topic-desc" class="text-[13px] font-semibold text-text-primary flex items-center gap-1.5">
								<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-accent-primary text-bg-primary">
									Base
								</span>
								<span>Deskripsi Topik Utama (Base Cerita Post 1) *</span>
							</label>
						</div>
						<textarea
							id="comp-topic-desc"
							bind:value={topicDescription}
							rows="2"
							placeholder="Contoh: Rekomendasi Parfum lokal by Ade Setiawan..."
							class="w-full bg-bg-primary border border-hairline rounded-xl px-3.5 py-2.5 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors resize-none"
						></textarea>
						<span class="text-[11px] text-text-muted">
							AI akan merangkai <strong>Utas 1</strong> sebagai hook tajam dan to-the-point yang mengarahkan ke daftar kurasi produk di bawahnya (diakhiri penunjuk 👇).
						</span>
					</div>
				{/if}

				<!-- Tone / Gaya Bahasa Selector (Common in both modes) -->
				<div class="flex flex-col gap-2 p-3.5 rounded-xl border border-hairline bg-bg-secondary/40">
					<span class="text-[13px] font-semibold text-text-primary">
						Gaya Bahasa / Tone Tulisan
					</span>
					<div class="flex flex-wrap items-center gap-1.5">
						{#each tonePresets as tPreset}
							<button
								type="button"
								on:click={() => { selectedTone = tPreset; customTone = ''; }}
								class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors {selectedTone === tPreset && !customTone ? 'bg-accent-primary text-bg-primary font-semibold' : 'bg-bg-primary text-text-secondary border border-hairline hover:text-text-primary hover:border-border-strong'}"
							>
								{tPreset}
							</button>
						{/each}
					</div>
					<input
						type="text"
						bind:value={customTone}
						placeholder="Atau ketik gaya bahasa kustom (contoh: 'gaya savage humoris', 'bahasa dokter akrab')..."
						class="w-full bg-bg-primary border border-hairline rounded-xl px-3.5 py-2 text-[12px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors mt-1"
					/>
				</div>

				{#if mode === 'cpnt'}
					<!-- ================= MODE 1: SINGLE PRODUCT CPNT ================= -->
					<!-- Shopee Affiliate URL -->
					<div class="flex flex-col gap-1.5">
						<div class="flex items-center justify-between">
							<label for="comp-aff-url" class="text-[13px] font-medium text-text-secondary">Link Shopee Affiliate (Wajib)</label>
							<button
								type="button"
								disabled={isExtractingSingle || !affiliateUrl.trim()}
								on:click={handleExtractSingle}
								class="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
								title="Otomatis mengisi nama produk, deskripsi, dan info diskon dari Shopee"
							>
								{#if isExtractingSingle}
									<svg class="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
										<path d="M12 2a10 10 0 0 1 10 10" />
									</svg>
									<span>Mengambil...</span>
								{:else}
									<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
										<polyline points="7 10 12 15 17 10" />
										<line x1="12" y1="15" x2="12" y2="3" />
									</svg>
									<span>Ambil Info Produk</span>
								{/if}
							</button>
						</div>
						<input
							id="comp-aff-url"
							type="url"
							bind:value={affiliateUrl}
							placeholder="https://shope.ee/... atau https://s.shopee.co.id/..."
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
				{:else if mode === 'listicle'}
					<!-- ================= MODE 2: MULTI-PRODUCT LISTICLE ================= -->
					<div class="flex flex-col gap-4">
						<div class="flex items-center justify-between">
							<span class="text-[13px] font-semibold text-text-primary">Daftar Produk Rekomendasi</span>
							<span class="text-[12px] text-text-muted">Utas 1 = Hook Topik (diakhiri 👇), Utas 2..N = 1 Post per Produk + Link</span>
						</div>

						{#each products as item, idx}
							<div class="p-4 rounded-xl border border-hairline bg-bg-secondary/30 flex flex-col gap-3 relative">
								<div class="flex items-center justify-between">
									<span class="text-[12px] font-mono font-bold text-text-primary flex items-center gap-1.5">
										<span class="w-5 h-5 rounded-full bg-accent-primary text-bg-primary flex items-center justify-center text-[10px]">
											{idx + 1}
										</span>
										<span>Produk #{idx + 1}</span>
									</span>
									{#if products.length > 1}
										<button
											type="button"
											on:click={() => removeProductItem(idx)}
											class="text-[11px] text-text-muted hover:text-status-danger transition-colors p-1"
											title="Hapus produk ini"
										>
											✕ Hapus
										</button>
									{/if}
								</div>

								<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
									<div class="flex flex-col gap-1">
										<label for={"prod-name-" + idx} class="text-[12px] font-medium text-text-secondary">Nama Produk (Wajib)</label>
										<input
											id={"prod-name-" + idx}
											type="text"
											bind:value={item.productName}
											placeholder="Contoh: Toner Centella Asiatica"
											class="w-full bg-bg-primary border border-hairline rounded-xl px-3 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
										/>
									</div>
									<div class="flex flex-col gap-1">
										<div class="flex items-center justify-between">
											<label for={"prod-aff-" + idx} class="text-[12px] font-medium text-text-secondary">Link Shopee Affiliate (Wajib)</label>
											<button
												type="button"
												disabled={extractingIndex === idx || !item.affiliateUrl.trim()}
												on:click={() => handleExtractProduct(idx)}
												class="text-[11px] font-medium px-2 py-0.5 rounded border border-hairline bg-bg-primary hover:bg-bg-hover text-text-primary transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
												title="Ambil Nama Produk dan Keunggulan dari link Shopee"
											>
												{#if extractingIndex === idx}
													<span class="animate-pulse">Mengambil...</span>
												{:else}
													<span>⚡ Ambil Info</span>
												{/if}
											</button>
										</div>
										<input
											id={"prod-aff-" + idx}
											type="url"
											bind:value={item.affiliateUrl}
											placeholder="https://shope.ee/..."
											class="w-full bg-bg-primary border border-hairline rounded-xl px-3 py-2 text-[13px] font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
										/>
									</div>
								</div>

								<div class="flex flex-col gap-1">
									<label for={"prod-key-" + idx} class="text-[12px] font-medium text-text-secondary">Keunggulan / Alasan Kenapa Produk Ini Bagus (Opsional)</label>
									<input
										id={"prod-key-" + idx}
										type="text"
										bind:value={item.keyPoint}
										placeholder="Contoh: Menenangkan kemerahan dalam semalam, tekstur cair cepat meresap..."
										class="w-full bg-bg-primary border border-hairline rounded-xl px-3 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors"
									/>
								</div>
							</div>
						{/each}

						{#if products.length < 6}
							<button
								type="button"
								on:click={addProductItem}
								class="py-2.5 px-4 rounded-xl border border-dashed border-border-strong hover:border-text-primary bg-bg-secondary/20 hover:bg-bg-secondary text-[13px] font-medium text-text-primary transition-all flex items-center justify-center gap-2"
							>
								<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<path d="M12 5v14M5 12h14" />
								</svg>
								<span>Tambah Produk #{products.length + 1} (Maks. 6)</span>
							</button>
						{/if}
					</div>
				{:else if mode === 'bulk'}
					<!-- ================= MODE 3: BULK IMPORT AUTOPILOT ================= -->
					<div class="flex flex-col gap-4">
						<div class="flex flex-col gap-2">
							<div class="flex items-center justify-between">
								<label for="comp-bulk-links" class="text-[13px] font-semibold text-text-primary">
									Daftar Link Shopee Affiliate (Maks. 15 Link)
								</label>
								<span class="text-[11px] font-mono px-2 py-0.5 rounded bg-bg-secondary text-text-secondary border border-hairline">
									{parsedBulkLinks.length} link terdeteksi
								</span>
							</div>
							<textarea
								id="comp-bulk-links"
								bind:value={bulkLinksText}
								rows="7"
								placeholder={`Tempel link Shopee di sini, 1 link per baris:\nhttps://s.shopee.co.id/xxx\nhttps://s.shopee.co.id/yyy\nhttps://s.shopee.co.id/zzz`}
								class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[13px] font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors resize-y"
							></textarea>
							<span class="text-[11px] text-text-muted leading-relaxed">
								Setiap link akan otomatis di-fetch informasinya, dibuatkan utas CPNT berkualitas tinggi, dan disebar ke jadwal kosong (auto-slot) tanpa tabrakan jadwal.
							</span>
							{#if selectedAccount && selectedAccount.posting_slots && selectedAccount.posting_slots.length > 0}
								<div class="p-2.5 rounded-xl border border-hairline bg-bg-primary flex items-center justify-between text-[11px]">
									<span class="text-text-secondary truncate">
										Jam tayang @{selectedAccount.username}: <strong class="text-text-primary font-mono">{selectedAccount.posting_slots.join(', ')} WIB</strong>
									</span>
									<a href="/accounts" class="text-text-primary underline font-medium ml-2 shrink-0">Ubah</a>
								</div>
							{/if}
						</div>

						<button
							type="button"
							on:click={handleBulkSchedule}
							disabled={isBulkScheduling || parsedBulkLinks.length === 0 || !selectedAccountId}
							class="w-full py-3.5 px-5 rounded-full font-bold text-[14px] transition-all flex items-center justify-center gap-2 border border-hairline bg-accent-primary text-bg-primary hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
						>
							{#if isBulkScheduling}
								<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
									<path d="M12 2a10 10 0 0 1 10 10" />
								</svg>
								<span>{bulkProgressText || 'Memproses & Menjadwalkan Massal...'}</span>
							{:else}
								<span>⚡ Jadwalkan {parsedBulkLinks.length} Utas Sekaligus ke Auto-Slot</span>
							{/if}
						</button>
					</div>
				{/if}

				<!-- Hook A/B Variant Generator (Stop-Scroll Optimizer) -->
				{#if mode !== 'bulk'}
					<div class="flex flex-col gap-3 p-4 rounded-xl border border-hairline bg-bg-secondary/30 mt-2">
						<div class="flex items-center justify-between">
							<div class="flex flex-col">
								<span class="text-[13px] font-semibold text-text-primary flex items-center gap-1.5">
									<span>Hook A/B Test (Utas 1 Stop-Scroll)</span>
									<span class="px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-bg-primary text-text-secondary border border-hairline font-bold">
										Optimasi CTR
									</span>
								</span>
								<span class="text-[11px] text-text-muted">
									Bandingkan 3 variasi sudut pandang kalimat pembuka untuk memicu audiens berhenti scrolling.
								</span>
							</div>
							<button
								type="button"
								on:click={handleGenerateHooks}
								disabled={isGeneratingHooks || (mode === 'cpnt' && !productName.trim()) || (mode === 'listicle' && !topicDescription.trim())}
								class="px-3 py-1.5 text-[11px] font-semibold rounded-lg border border-hairline bg-bg-primary hover:bg-bg-hover text-text-primary transition-all flex items-center gap-1.5 disabled:opacity-50 flex-shrink-0"
							>
								{#if isGeneratingHooks}
									<svg class="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
										<path d="M12 2a10 10 0 0 1 10 10" />
									</svg>
									<span>Mencari...</span>
								{:else}
									<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
									</svg>
									<span>Cari 3 Variasi Hook</span>
								{/if}
							</button>
						</div>

						{#if hookVariants.length > 0}
							<div class="grid grid-cols-1 gap-2 pt-1">
								{#each hookVariants as variant}
									<button
										type="button"
										on:click={() => selectedHook = variant.hook}
										class="p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 {selectedHook === variant.hook ? 'bg-bg-primary border-border-strong ring-1 ring-border-strong' : 'bg-bg-primary/50 border-hairline hover:border-border-strong/60'}"
									>
										<div class="flex items-center justify-between">
											<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase {selectedHook === variant.hook ? 'bg-accent-primary text-bg-primary' : 'bg-bg-secondary text-text-secondary border border-hairline'}">
												{variant.label}
											</span>
											{#if selectedHook === variant.hook}
												<span class="text-[11px] font-bold text-text-primary flex items-center gap-1">
													✓ Terpilih untuk Utas 1
												</span>
											{/if}
										</div>
										<p class="text-[12px] text-text-primary leading-relaxed font-sans">
											{variant.hook}
										</p>
									</button>
								{/each}
							</div>
						{/if}

						{#if selectedHook}
							<div class="flex items-center justify-between pt-1 text-[11px]">
								<span class="text-text-muted truncate">Utas 1 akan menggunakan hook di atas saat di-generate.</span>
								<button
									type="button"
									on:click={() => selectedHook = ''}
									class="text-text-muted hover:text-status-danger underline flex-shrink-0"
								>
									Reset Hook
								</button>
							</div>
						{/if}
					</div>
				{/if}
			</div>

			<!-- Section 2: Target Account & Settings -->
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
						{#if selectedAccount && selectedAccount.posting_slots && selectedAccount.posting_slots.length > 0}
							<div class="flex items-center justify-between text-[11px] text-text-muted mt-0.5 px-0.5">
								<span class="truncate">Preset jam tayang: <strong class="text-text-primary font-mono">{selectedAccount.posting_slots.join(', ')} WIB</strong></span>
								<a href="/accounts" class="text-text-secondary hover:text-text-primary underline ml-2 shrink-0">Kelola</a>
							</div>
						{/if}
					{/if}
				</div>

				<!-- Voice Persona Selector -->
				<div class="flex flex-col gap-2 pt-2 border-t border-hairline">
					<div class="flex items-center justify-between">
						<span class="text-[13px] font-semibold text-text-primary">Voice Persona (Karakter Gaya Bahasa)</span>
						<span class="text-[11px] text-text-muted">Anti-Robotik & Natural</span>
					</div>
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
						{#each personaOptions as persona}
							<button
								type="button"
								on:click={() => selectedPersona = persona.id}
								class="p-2.5 rounded-xl border text-left transition-all flex flex-col gap-0.5 {selectedPersona === persona.id ? 'bg-bg-secondary border-border-strong ring-1 ring-border-strong' : 'bg-bg-primary border-hairline hover:border-border-strong/60'}"
							>
								<span class="text-[12px] font-bold text-text-primary">{persona.label}</span>
								<span class="text-[11px] text-text-muted line-clamp-1">{persona.desc}</span>
							</button>
						{/each}
					</div>
					{#if selectedPersona === 'custom'}
						<input
							type="text"
							bind:value={customPersona}
							placeholder="Instruksi persona kustom (contoh: Gaya Dokter Tirta yang edukatif & tegas, atau gaya Ade Setiawan)..."
							class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong transition-colors mt-1"
						/>
					{/if}
				</div>

				<!-- Rule Selector Component (only for CPNT mode) -->
				{#if mode === 'cpnt'}
					<RuleSelector
						bind:postCount={postCount}
						bind:selectedRules={selectedRules}
						bind:selectedPresetId={selectedPresetId}
						{rulesPresets}
					/>
				{/if}

				<!-- Cover Image Section (Manual Upload or AI Generate) -->
				<div class="flex flex-col gap-3 pt-4 border-t border-hairline">
					<div class="flex items-center justify-between">
						<div class="flex flex-col">
							<span class="text-[13px] font-semibold text-text-primary">Gambar Sampul Utas 1</span>
							<span class="text-[12px] text-text-muted">
								Unggah gambar manual dari perangkat atau aktifkan generate otomatis via AI.
							</span>
						</div>
					</div>

					<input
						type="file"
						accept="image/jpeg,image/png"
						bind:this={fileInputRef}
						on:change={handleFileUpload}
						class="hidden"
					/>

					{#if mediaUrl}
						<div class="flex items-center justify-between p-3 bg-bg-secondary rounded-xl border border-hairline">
							<div class="flex items-center gap-3 min-w-0">
								<img
									src={mediaUrl}
									alt="Preview sampul"
									class="w-12 h-12 object-cover rounded-lg border border-hairline flex-shrink-0"
								/>
								<div class="flex flex-col min-w-0">
									<span class="text-[12px] font-semibold text-text-primary truncate">Sampul Terpasang (Utas 1)</span>
									<span class="text-[11px] text-text-muted truncate font-mono">Otomatis dihapus dari storage setelah terbit</span>
								</div>
							</div>
							<div class="flex items-center gap-2 flex-shrink-0">
								<button
									type="button"
									on:click={() => fileInputRef?.click()}
									disabled={isUploadingImage}
									class="px-2.5 py-1 text-[12px] border border-hairline rounded-lg font-medium text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
								>
									Ganti
								</button>
								<button
									type="button"
									on:click={() => handleRemovePostImage(0)}
									class="px-2.5 py-1 text-[12px] border border-hairline rounded-lg font-medium text-text-muted hover:text-text-primary hover:border-border-strong transition-colors"
								>
									Hapus
								</button>
							</div>
						</div>
					{:else}
						<div class="flex flex-col gap-1.5">
							<div class="flex items-center gap-2">
								<button
									type="button"
									on:click={() => fileInputRef?.click()}
									disabled={isUploadingImage}
									class="flex items-center gap-2 px-3 py-2 text-[12px] font-medium border border-hairline rounded-xl bg-bg-secondary text-text-primary hover:bg-bg-hover hover:border-border-strong transition-colors disabled:opacity-50"
								>
									{#if isUploadingImage}
										<svg class="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
											<path d="M12 2a10 10 0 0 1 10 10" />
										</svg>
										<span>Mengunggah...</span>
									{:else}
										<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
											<polyline points="17 8 12 3 7 8" />
											<line x1="12" y1="3" x2="12" y2="15" />
										</svg>
										<span>Unggah Gambar Utas 1 (JPG/PNG, maks. 4MB)</span>
									{/if}
								</button>
							</div>
							<span class="text-[11px] text-text-muted">
								Tip: Anda juga bisa pasang foto di <strong>Utas 2, 3, dst.</strong> langsung lewat tombol <strong>Foto</strong> di panel Pratinjau Utas. Gambar otomatis dihapus dari storage setelah terbit.
							</span>
						</div>
					{/if}

					<!-- Toggle AI Product Cover Image -->
					<div class="flex items-center justify-between pt-2">
						<div class="flex flex-col">
							<span class="text-[12px] font-medium text-text-secondary">Generate Sampul dengan AI (Imagen)</span>
							<span class="text-[11px] text-text-muted">
								{mode === 'listicle' ? 'AI akan membuat visual tema estetis sesuai deskripsi topik' : 'AI akan membuat visual produk estetik'}
							</span>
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
				</div>

				<!-- Schedule Time Picker with Smart Auto-Slot -->
				<div class="flex flex-col gap-2 pt-4 border-t border-hairline">
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-1.5">
							<label for="comp-schedule-time" class="text-[13px] font-medium text-text-secondary">
								Waktu Publikasi Utas
							</label>
							{#if selectedAccount?.posting_slots}
								<span class="text-[10px] px-1.5 py-0.5 rounded bg-bg-secondary text-text-muted border border-hairline font-mono" title="Preset jam tayang akun terpilih">
									{selectedAccount.posting_slots.length} slot/hari
								</span>
							{/if}
						</div>
						<button
							type="button"
							on:click={handleApplyNextSlot}
							disabled={isLoadingSlot || !selectedAccountId}
							class="text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary transition-all flex items-center gap-1.5 disabled:opacity-50"
							title="Cari slot jam tayang kosong berikutnya dari preset akun ini"
						>
							{#if isLoadingSlot}
								<svg class="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
									<path d="M12 2a10 10 0 0 1 10 10" />
								</svg>
								<span>Mencari Slot...</span>
							{:else}
								<span>⚡ Auto-Slot Terdekat</span>
							{/if}
						</button>
					</div>

					<input
						id="comp-schedule-time"
						type="datetime-local"
						bind:value={scheduledTime}
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] font-mono text-text-primary focus:outline-none focus:border-border-strong transition-colors"
					/>

					{#if autoSlotFormatted}
						<div class="flex items-center gap-1.5 text-[11px] text-text-secondary">
							<span class="w-1.5 h-1.5 rounded-full bg-accent-primary"></span>
							<span>Slot otomatis: <strong>{autoSlotFormatted}</strong> (bebas tabrakan jadwal)</span>
						</div>
					{/if}
				</div>

				<!-- Generate with AI Action Button (only for CPNT & Listicle) -->
				{#if mode !== 'bulk'}
					<button
						type="button"
						on:click={handleGenerateAI}
						disabled={isGenerating || (mode === 'cpnt' && (!affiliateUrl.trim() || !productName.trim())) || (mode === 'listicle' && (!topicDescription.trim() || products.every(p => !p.productName.trim() || !p.affiliateUrl.trim())))}
						class="w-full py-3 px-5 mt-2 rounded-full font-semibold text-[14px] transition-all flex items-center justify-center gap-2 border border-hairline bg-bg-secondary text-text-primary hover:bg-bg-hover hover:border-border-strong disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{#if isGenerating}
							<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
								<path d="M12 2a10 10 0 0 1 10 10" />
							</svg>
							<span>Menghasilkan Utas dengan AI...</span>
						{:else}
							<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
							</svg>
							<span>{mode === 'listicle' ? 'Generate Utas Rekomendasi Berantai' : 'Generate Utas dengan AI CPNT'}</span>
						{/if}
					</button>
				{/if}
			</div>
		</div>

		<!-- Right Column: Interactive Thread Preview (5 cols) -->
		<div class="lg:col-span-5 lg:sticky lg:top-8">
			<ThreadPreview
				bind:posts={posts}
				bind:mediaUrls={mediaUrls}
				{postLabels}
				{selectedAccount}
				{isScheduling}
				{regeneratingIndex}
				{uploadingImageIndex}
				lastError={errorMessage}
				lastSuccess={successMessage}
				onDismissAlert={() => { errorMessage = ''; successMessage = ''; closeToast(); }}
				onSchedule={handleSchedule}
				onRegeneratePost={mode !== 'bulk' ? handleRegenerateSinglePost : null}
				onUploadImage={handleUploadPostImage}
				onRemoveImage={handleRemovePostImage}
			/>
		</div>
	</div>
</div>
