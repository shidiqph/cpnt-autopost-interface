<script>
	export let postCount = 4
	export let selectedRules = ['C', 'P', 'N', 'T']
	export let rulesPresets = []
	export let selectedPresetId = ''

	const allRules = [
		{ key: 'C', label: 'C — Ceritain Siapa Lo', desc: 'Sudut pandang orang pertama + masalah sepele' },
		{ key: 'P', label: 'P — Produk + Masalah', desc: 'Soroti rasa malu & kebiasaan/produk lama' },
		{ key: 'N', label: 'N — Nampol / Otoritas', desc: 'Validasi dari figur otoritas spesifik' },
		{ key: 'T', label: 'T — Target + Link + Urgency', desc: 'Audiens spesifik, harga promo & link Shopee (Wajib)' }
	]

	function handlePostCountChange(count) {
		postCount = count
		if (count === 4) {
			selectedRules = ['C', 'P', 'N', 'T']
		} else {
			// Ensure T is always included
			if (!selectedRules.includes('T')) {
				selectedRules = [...selectedRules, 'T']
			}
		}
	}

	function toggleRule(key) {
		if (key === 'T') return // T is locked active

		if (selectedRules.includes(key)) {
			// Don't remove if it would result in fewer rules than postCount
			if (selectedRules.length > 1) {
				selectedRules = selectedRules.filter(r => r !== key)
			}
		} else {
			selectedRules = [...selectedRules, key]
		}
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
		<span class="text-[13px] font-medium text-text-secondary">Panjang Rantai Utas</span>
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

	<!-- CPNT Rules Checkboxes (visible when postCount < 4) -->
	{#if postCount < 4}
		<div class="flex flex-col gap-2 pt-2 border-t border-hairline">
			<span class="text-[13px] font-medium text-text-secondary">Pilih Komponen Formula CPNT</span>
			<div class="flex flex-col gap-2">
				{#each allRules as rule}
					{@const checked = selectedRules.includes(rule.key)}
					{@const isLocked = rule.key === 'T'}

					<label class="flex items-start gap-3 p-2.5 rounded-xl border border-hairline cursor-pointer transition-colors {checked ? 'bg-bg-secondary border-border-strong' : 'bg-transparent opacity-60'}">
						<input
							type="checkbox"
							checked={checked}
							disabled={isLocked}
							on:change={() => toggleRule(rule.key)}
							class="mt-0.5 rounded border-hairline text-accent-primary focus:ring-0 disabled:opacity-50"
						/>
						<div class="flex flex-col">
							<span class="text-[13px] font-semibold text-text-primary">{rule.label}</span>
							<span class="text-[12px] text-text-muted">{rule.desc}</span>
						</div>
					</label>
				{/each}
			</div>
		</div>
	{/if}
</div>
