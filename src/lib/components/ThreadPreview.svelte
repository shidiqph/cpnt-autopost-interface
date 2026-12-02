<script>
	export let posts = ['']
	export let postLabels = []
	export let mediaUrls = ['']
	export let selectedAccount = null
	export let isScheduling = false
	export let regeneratingIndex = -1
	export let uploadingImageIndex = -1
	export let lastError = ''
	export let lastSuccess = ''
	export let onDismissAlert = () => {}
	export let onSchedule = () => {}
	export let onRegeneratePost = null
	export let onUploadImage = null
	export let onRemoveImage = null

	let postFileInputs = []

	// Reactive check if any post exceeds 500 characters
	$: hasError = posts.some(p => (p || '').length > 500)
	$: isEmpty = posts.every(p => !(p || '').trim())

	function addPost() {
		if (posts.length < 10) {
			posts = [...posts, '']
			mediaUrls = [...mediaUrls, '']
		}
	}

	function removePost(index) {
		if (posts.length > 1) {
			const removedImg = mediaUrls[index]
			if (removedImg && onRemoveImage) {
				onRemoveImage(index)
			}
			posts = posts.filter((_, i) => i !== index)
			mediaUrls = mediaUrls.filter((_, i) => i !== index)
		}
	}

	function handleFileSelected(index, e) {
		const file = e.currentTarget.files?.[0]
		if (file && onUploadImage) {
			onUploadImage(index, file)
		}
		e.currentTarget.value = ''
	}

	function countWords(text) {
		const cleaned = (text || '')
			.replace(/https?:\/\/\S+/g, '')
			.trim()
		if (!cleaned) return 0
		return cleaned.split(/\s+/).filter(Boolean).length
	}

	function autoResize(node, _value) {
		function resize() {
			node.style.height = 'auto'
			node.style.height = `${node.scrollHeight}px`
		}
		node.addEventListener('input', resize)
		resize()
		return {
			update() {
				resize()
			},
			destroy() {
				node.removeEventListener('input', resize)
			}
		}
	}
</script>

<div class="flex flex-col h-full bg-bg-primary rounded-2xl border border-hairline p-5">
	<div class="flex items-center justify-between pb-4 border-b border-hairline mb-4">
		<div class="flex items-center gap-2.5">
			<span class="text-[14px] font-semibold tracking-tight text-text-primary">Pratinjau Utas</span>
			<span class="text-[12px] font-medium text-text-muted px-2 py-0.5 rounded-full bg-bg-secondary border border-hairline">
				{posts.length} {posts.length > 1 ? 'posts' : 'post'}
			</span>
		</div>
		{#if posts.length < 10}
			<button
				type="button"
				on:click={addPost}
				class="text-[12px] font-medium text-text-secondary hover:text-text-primary px-2.5 py-1 rounded-full border border-hairline hover:bg-bg-hover transition-colors"
			>
				+ Tambah Balasan
			</button>
		{/if}
	</div>

	<!-- Thread Timeline -->
	<div class="flex-1 overflow-y-auto pr-1">
		{#each posts as post, i}
			{@const charCount = (post || '').length}
			{@const wordCount = countWords(post)}
			{@const isOverLimit = charCount > 500}
			{@const isLast = i === posts.length - 1}
			{@const isRegeneratingThis = regeneratingIndex === i}

			<div class="relative flex gap-3.5 group">
				<!-- Left Column: Avatar & Vertical Thread Connector Line -->
				<div class="flex flex-col items-center">
					<div class="w-9 h-9 rounded-full bg-bg-secondary border border-hairline overflow-hidden shrink-0 flex items-center justify-center">
						{#if selectedAccount && selectedAccount.avatar_url}
							<img src={selectedAccount.avatar_url} alt={selectedAccount.username} class="w-full h-full object-cover" />
						{:else}
							<svg class="w-5 h-5 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
								<circle cx="12" cy="8" r="4" />
								<path d="M20 21a8 8 0 1 0-16 0" />
							</svg>
						{/if}
					</div>

					<!-- Vertical Connector Line between posts -->
					{#if !isLast}
						<div class="w-[2px] flex-1 bg-border-hairline my-1.5 transition-colors"></div>
					{/if}
				</div>

				<!-- Right Column: Header, Inline Text Area, Image, Counter -->
				<div class="flex-1 pb-6 min-w-0">
					<!-- Post Author Header -->
					<div class="flex items-center justify-between gap-2 mb-1.5">
						<div class="flex items-center gap-2 min-w-0">
							<span class="text-[14px] font-semibold text-text-primary truncate">
								{selectedAccount ? selectedAccount.username : 'akun_anda'}
							</span>
							<span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-bg-secondary border border-hairline text-text-secondary shrink-0">
								{postLabels[i] || `Utas ${i + 1}`}
							</span>
						</div>

						<div class="flex items-center gap-1 shrink-0">
							{#if onRegeneratePost}
								<button
									type="button"
									on:click={() => onRegeneratePost(i)}
									disabled={regeneratingIndex !== -1}
									class="text-[11px] font-semibold px-2 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary transition-colors flex items-center gap-1 disabled:opacity-50"
									title={`Generate ulang hanya Utas ${i + 1}`}
								>
									<svg class="w-3 h-3 {isRegeneratingThis ? 'animate-spin' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<path d="M21 12a9 9 0 1 1-2.64-6.36" />
										<polyline points="21 3 21 9 15 9" />
									</svg>
									<span>{isRegeneratingThis ? 'Generating...' : 'Generate Ulang'}</span>
								</button>
							{/if}

							{#if posts.length > 1}
								<button
									type="button"
									on:click={() => removePost(i)}
									class="opacity-70 group-hover:opacity-100 text-[12px] text-text-muted hover:text-status-danger p-1 rounded transition-opacity"
									title="Hapus post ini"
								>
									<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<line x1="18" y1="6" x2="6" y2="18" />
										<line x1="6" y1="6" x2="18" y2="18" />
									</svg>
								</button>
							{/if}
						</div>
					</div>

					<!-- Inline Editable Text Area -->
					<textarea
						use:autoResize={post}
						bind:value={posts[i]}
						disabled={isRegeneratingThis}
						placeholder={i === 0 ? 'Tulis atau generate pembuka utas...' : 'Tulis balasan utas berikutnya...'}
						rows="3"
						class="w-full bg-transparent resize-none outline-none text-[15px] leading-relaxed text-text-primary placeholder:text-text-muted font-sans border-0 p-0 focus:ring-0 disabled:opacity-50"
					></textarea>

					<!-- Per-Post Image Preview -->
					{#if mediaUrls[i]}
						<div class="relative mt-3 rounded-xl overflow-hidden border border-hairline max-h-64 bg-bg-secondary">
							<img src={mediaUrls[i]} alt={`Media Utas ${i + 1}`} class="w-full h-full object-contain max-h-64" />
							<button
								type="button"
								on:click={() => onRemoveImage ? onRemoveImage(i) : (mediaUrls = mediaUrls.map((u, idx) => idx === i ? '' : u))}
								class="absolute top-2 right-2 bg-black/70 hover:bg-black text-white p-1.5 rounded-full text-[11px] transition-colors"
								title="Hapus gambar utas ini"
							>
								<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<line x1="18" y1="6" x2="6" y2="18" />
									<line x1="6" y1="6" x2="18" y2="18" />
								</svg>
							</button>
						</div>
					{/if}

					<!-- Threads Actions Bar & Character Counter -->
					<div class="flex items-center justify-between mt-3 pt-2 text-text-muted gap-2">
						<div class="flex items-center gap-3 text-text-muted">
							{#if onUploadImage}
								<input
									type="file"
									accept="image/jpeg,image/png"
									bind:this={postFileInputs[i]}
									on:change={(e) => handleFileSelected(i, e)}
									class="hidden"
								/>
								<button
									type="button"
									on:click={() => postFileInputs[i]?.click()}
									disabled={uploadingImageIndex !== -1}
									class="text-[11px] font-medium px-2 py-1 rounded-lg border border-hairline bg-bg-secondary hover:bg-bg-hover text-text-primary transition-colors flex items-center gap-1 disabled:opacity-50"
									title={`Pasang gambar JPG/PNG (maks. 4MB) pada Utas ${i + 1}`}
								>
									{#if uploadingImageIndex === i}
										<svg class="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
											<path d="M12 2a10 10 0 0 1 10 10" />
										</svg>
										<span>Mengunggah...</span>
									{:else}
										<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
											<rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
											<circle cx="8.5" cy="8.5" r="1.5" />
											<polyline points="21 15 16 10 5 21" />
										</svg>
										<span>{mediaUrls[i] ? 'Ganti Foto' : 'Foto'}</span>
									{/if}
								</button>
							{/if}

							<!-- Decorative Threads action icons (Heart, Reply, Repost) -->
							<svg class="w-4 h-4 hidden sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
								<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
							</svg>
							<svg class="w-4 h-4 hidden sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
								<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
							</svg>
							<svg class="w-4 h-4 hidden sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
								<polyline points="17 1 21 5 17 9" />
								<path d="M3 11V9a4 4 0 0 1 4-4h14" />
								<polyline points="7 23 3 19 7 15" />
								<path d="M21 13v2a4 4 0 0 1-4 4H3" />
							</svg>
						</div>

						<!-- Tabular Word & Character Counter -->
						<div class="flex items-center gap-2 text-[12px] font-mono tabular-nums">
							<span class="text-text-muted">{wordCount} kata</span>
							<span class="text-text-muted">·</span>
							<span class={isOverLimit ? 'text-status-danger font-semibold' : 'text-text-secondary'}>
								{charCount} / 500
							</span>
						</div>
					</div>
				</div>
			</div>
		{/each}
	</div>

	<!-- Bottom Action: Schedule Button & Feedback Alerts -->
	<div class="pt-4 border-t border-hairline mt-auto flex flex-col gap-3">
		{#if lastError}
			<div class="p-3 rounded-xl text-[12px] bg-status-danger/10 border border-status-danger/25 text-status-danger flex items-start justify-between gap-2">
				<div class="flex items-start gap-2">
					<svg class="w-4 h-4 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<circle cx="12" cy="12" r="10" />
						<line x1="12" y1="8" x2="12" y2="12" />
						<line x1="12" y1="16" x2="12.01" y2="16" />
					</svg>
					<span class="leading-relaxed font-medium">{lastError}</span>
				</div>
				<button type="button" on:click={onDismissAlert} class="hover:opacity-80 p-0.5" title="Tutup peringatan">✕</button>
			</div>
		{/if}

		{#if lastSuccess}
			<div class="p-3 rounded-xl text-[12px] bg-bg-secondary border border-border-strong text-text-primary flex items-start justify-between gap-2">
				<div class="flex items-start gap-2">
					<svg class="w-4 h-4 shrink-0 mt-0.5 text-text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<polyline points="20 6 9 17 4 12" />
					</svg>
					<div class="flex flex-col gap-1">
						<span class="leading-relaxed font-semibold">{lastSuccess}</span>
						<a href="/queue" class="underline text-text-primary font-bold hover:opacity-80">
							Buka Antrean Postingan &rarr;
						</a>
					</div>
				</div>
				<button type="button" on:click={onDismissAlert} class="hover:opacity-80 p-0.5" title="Tutup notifikasi">✕</button>
			</div>
		{/if}

		<button
			type="button"
			on:click={onSchedule}
			disabled={hasError || isEmpty || isScheduling || !selectedAccount}
			class="w-full py-3 px-5 rounded-full font-semibold text-[14px] transition-opacity flex items-center justify-center gap-2 bg-accent-primary text-bg-primary disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
		>
			{#if isScheduling}
				<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
					<path d="M12 2a10 10 0 0 1 10 10" />
				</svg>
				<span>Menjadwalkan Utas...</span>
			{:else}
				<span>Jadwalkan Utas</span>
			{/if}
		</button>
		{#if !selectedAccount}
			<p class="text-[12px] text-center text-text-muted">Pilih akun Meta Threads tujuan di formulir sebelah kiri</p>
		{:else if hasError}
			<p class="text-[12px] text-center text-status-danger">Salah satu post melebihi batas 500 karakter</p>
		{/if}
	</div>
</div>
