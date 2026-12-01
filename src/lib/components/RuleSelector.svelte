<script>
	export let postCount = 4
	export let selectedRules = ['C', 'P', 'N', 'T']
	export let rulesPresets = []
	export let selectedPresetId = ''

	const allRules = [
		{ key: 'C', label: 'C — Ceritain Siapa Lo', desc: 'POV orang pertama + masalah sepele/efek malu' },
		{ key: 'P', label: 'P — Produk + Masalah', desc: 'Soroti rasa kesal & kebiasaan/produk lama yang salah' },
		{ key: 'N', label: 'N — Nampol / Otoritas', desc: 'Validasi singkat dari figur otoritas spesifik' },
		{ key: 'T', label: 'T — Target + Promo + Urgency', desc: 'Audiens spesifik, harga promo & urgency' }
	]

	const defaultOrder = ['C', 'P', 'N', 'T']

	function syncRulesLength(count) {
		const current = Array.isArray(selectedRules) ? [...selectedRules] : []
		if (current.length > count) {
			selectedRules = current.slice(0, count)
			return
		}
		while (current.length < count) {
			const nextUnused = defaultOrder.find(r => !current.includes(r))
			current.push(nextUnused || defaultOrder[current.length % defaultOrder.length])
		}
		selectedRules = current
	}

	function handlePostCountChange(count) {
		postCount = count
		syncRulesLength(count)
	}

	function handleSlotRuleChange(index, value) {
		selectedRules = selectedRules.map((r, i) => (i === index ? value : r))
	}

	// Ensure selectedRules stays 1-to-1 with postCount on mount or external updates
	$: if (selectedRules.length !== postCount) {
		syncRulesLength(postCount)
	}
</script>

<div class="flex flex-col gap-5">
	<!-- Rule Preset Selector -->
	<div class="flex flex-col gap-1.5">
		<label for="rule-preset-select" class="text-[13px] font-medium text-text-secondary">Preset Copywriting CPNT</label>
		<select
			id="rule-preset-select"
			bind:value={selectedPresetId}
			class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-border-strong transition-colors"
		>
			<option value="">Default (Formula CPNT Standar)</option>
			{#each rulesPresets as preset}
				<option value={preset.id}>{preset.name}</option>
			{/each}
		</select>
	</div>

	<!-- Segmented Control: Post Count (1 - 4) -->
	<div class="flex flex-col gap-2">
		<div class="flex items-center justify-between">
			<span class="text-[13px] font-medium text-text-secondary">Panjang Rantai Utas</span>
			<span class="text-[11px] text-text-muted">Micro-post 15–30 kata/utas</span>
		</div>
		<div class="grid grid-cols-4 p-1 bg-bg-secondary rounded-xl border border-hairline">
			{#each [1, 2, 3, 4] as count}
				<button
					type="button"
					on:click={() => handlePostCountChange(count)}
					class="py-1.5 text-[13px] font-semibold rounded-lg transition-all text-center {postCount === count ? 'bg-bg-primary text-text-primary shadow-sm border border-border-strong font-bold ring-1 ring-border-strong' : 'text-text-secondary hover:text-text-primary'}"
				>
					{count} {count === 1 ? 'Post' : 'Posts'}
				</button>
			{/each}
		</div>
	</div>

	<!-- 1-to-1 Slot Formula Dropdowns (Utas 1..N) -->
	<div class="flex flex-col gap-2.5 pt-2 border-t border-hairline">
		<div class="flex items-center justify-between">
			<span class="text-[13px] font-medium text-text-secondary">Formula per Utas (1 Utas = 1 Formula)</span>
			<span class="text-[11px] text-text-muted">Urutan bebas</span>
		</div>

		<div class="flex flex-col gap-2">
			{#each Array(postCount) as _, i}
				{@const currentRuleKey = selectedRules[i] || defaultOrder[i % 4]}
				{@const currentRuleMeta = allRules.find(r => r.key === currentRuleKey)}
				{@const isLastSlot = i === postCount - 1}

				<div class="p-2.5 rounded-xl border border-hairline bg-bg-secondary flex flex-col gap-1.5">
					<div class="flex items-center gap-2.5">
						<div class="flex items-center gap-1.5 shrink-0 min-w-[78px]">
							<span class="text-[12px] font-mono font-bold text-text-primary">Utas {i + 1}</span>
						</div>

						<select
							aria-label={`Formula untuk Utas ${i + 1}`}
							value={currentRuleKey}
							on:change={(e) => handleSlotRuleChange(i, e.currentTarget.value)}
							class="flex-1 bg-bg-primary border border-hairline rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-text-primary focus:outline-none focus:border-border-strong transition-colors"
						>
							{#each allRules as rule}
								<option value={rule.key}>{rule.label}</option>
							{/each}
						</select>

						{#if isLastSlot}
							<span class="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-bg-primary border border-hairline text-text-secondary shrink-0" title="Link Shopee Affiliate otomatis disisipkan di utas terakhir">
								+ Link
							</span>
						{/if}
					</div>
					{#if currentRuleMeta}
						<span class="text-[11px] text-text-muted pl-[88px] leading-snug">{currentRuleMeta.desc}</span>
					{/if}
				</div>
			{/each}
		</div>

		<span class="text-[11px] text-text-muted leading-relaxed">
			Link Shopee otomatis disisipkan di <strong class="text-text-secondary">Utas {postCount}</strong> tanpa wajib memilih formula T.
		</span>
	</div>
</div>
