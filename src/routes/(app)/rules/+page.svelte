<script>
	import { onMount } from 'svelte'
	import { rulesApi } from '$lib/api.js'

	let rules = []
	let isLoading = true
	let errorMessage = ''
	let successMessage = ''

	// Modal form state
	let isModalOpen = false
	let editingRuleId = null
	let formName = ''
	let formPersonaC = ''
	let formPainAngleP = ''
	let formAuthorityN = ''
	let formToneInstructions = ''
	let isSaving = false

	onMount(loadRules)

	async function loadRules() {
		isLoading = true
		errorMessage = ''
		try {
			rules = await rulesApi.list()
		} catch (err) {
			errorMessage = err.message || 'Gagal memuat daftar preset CPNT.'
		} finally {
			isLoading = false
		}
	}

	function openCreateModal() {
		editingRuleId = null
		formName = ''
		formPersonaC = ''
		formPainAngleP = ''
		formAuthorityN = ''
		formToneInstructions = ''
		isModalOpen = true
	}

	function openEditModal(rule) {
		editingRuleId = rule.id
		formName = rule.name || ''
		formPersonaC = rule.persona_c || ''
		formPainAngleP = rule.pain_angle_p || ''
		formAuthorityN = rule.authority_n || ''
		formToneInstructions = rule.tone_instructions || ''
		isModalOpen = true
	}

	async function handleSave() {
		if (!formName.trim()) {
			errorMessage = 'Nama preset wajib diisi.'
			return
		}

		isSaving = true
		try {
			const payload = {
				name: formName.trim(),
				persona_c: formPersonaC.trim() || null,
				pain_angle_p: formPainAngleP.trim() || null,
				authority_n: formAuthorityN.trim() || null,
				tone_instructions: formToneInstructions.trim() || null
			}

			if (editingRuleId) {
				const updated = await rulesApi.update(editingRuleId, payload)
				rules = rules.map(r => r.id === editingRuleId ? updated : r)
				successMessage = 'Preset aturan berhasil diperbarui.'
			} else {
				const created = await rulesApi.create(payload)
				rules = [created, ...rules]
				successMessage = 'Preset aturan baru berhasil dibuat.'
			}
			isModalOpen = false
		} catch (err) {
			errorMessage = err.message || 'Gagal menyimpan preset.'
		} finally {
			isSaving = false
		}
	}

	async function handleDelete(id) {
		if (!confirm('Hapus preset copywriting ini?')) return

		try {
			await rulesApi.delete(id)
			rules = rules.filter(r => r.id !== id)
			successMessage = 'Preset berhasil dihapus.'
		} catch (err) {
			errorMessage = err.message || 'Gagal menghapus preset.'
		}
	}
</script>

<svelte:head>
	<title>Rules — CPNT AutoPost</title>
</svelte:head>

<div class="max-w-5xl mx-auto p-4 md:p-8">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
		<div class="flex flex-col gap-1">
			<h1 class="text-[20px] font-bold tracking-tight text-text-primary">Preset Formula CPNT</h1>
			<p class="text-[14px] text-text-secondary">Kelola karakter persona, sudut pandang masalah, dan otoritas copywriting Anda</p>
		</div>

		<button
			type="button"
			on:click={openCreateModal}
			class="px-4 py-2.5 rounded-full bg-accent-primary text-bg-primary text-[14px] font-semibold hover:opacity-90 transition-opacity self-start sm:self-auto"
		>
			+ Tambah Preset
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

	<!-- Rules List -->
	{#if isLoading}
		<div class="py-16 text-center text-text-muted text-[14px]">
			Memuat preset...
		</div>
	{:else if rules.length === 0}
		<div class="py-16 text-center rounded-2xl border border-hairline bg-bg-primary flex flex-col items-center gap-3">
			<span class="text-[15px] font-semibold text-text-primary">Belum ada preset CPNT kustom</span>
			<p class="text-[13px] text-text-muted max-w-sm">
				Secara default AI menggunakan formula standar CPNT. Anda dapat menambahkan preset khusus untuk niche produk tertentu.
			</p>
			<button
				type="button"
				on:click={openCreateModal}
				class="text-[13px] font-semibold text-accent-primary hover:underline mt-1"
			>
				+ Buat Preset Pertama
			</button>
		</div>
	{:else}
		<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
			{#each rules as rule}
				<div class="p-5 rounded-2xl border border-hairline bg-bg-primary flex flex-col justify-between gap-4 transition-colors hover:border-border-strong">
					<div class="flex flex-col gap-3">
						<div class="flex items-center justify-between pb-2 border-b border-hairline">
							<h3 class="text-[15px] font-bold text-text-primary truncate">{rule.name}</h3>
							<div class="flex items-center gap-2">
								<button
									type="button"
									on:click={() => openEditModal(rule)}
									class="text-[12px] font-medium text-text-secondary hover:text-text-primary"
								>
									Edit
								</button>
								<button
									type="button"
									on:click={() => handleDelete(rule.id)}
									class="text-[12px] font-medium text-text-muted hover:text-status-danger"
								>
									Hapus
								</button>
							</div>
						</div>

						<div class="flex flex-col gap-2 text-[13px]">
							{#if rule.persona_c}
								<div>
									<span class="font-semibold text-text-secondary">Persona C:</span>
									<span class="text-text-primary ml-1">{rule.persona_c}</span>
								</div>
							{/if}
							{#if rule.pain_angle_p}
								<div>
									<span class="font-semibold text-text-secondary">Pain Angle P:</span>
									<span class="text-text-primary ml-1">{rule.pain_angle_p}</span>
								</div>
							{/if}
							{#if rule.authority_n}
								<div>
									<span class="font-semibold text-text-secondary">Otoritas N:</span>
									<span class="text-text-primary ml-1">{rule.authority_n}</span>
								</div>
							{/if}
							{#if rule.tone_instructions}
								<div>
									<span class="font-semibold text-text-secondary">Instruksi Tone:</span>
									<span class="text-text-primary ml-1">{rule.tone_instructions}</span>
								</div>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- Create / Edit Preset Modal -->
{#if isModalOpen}
	<div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
		<div class="w-full max-w-lg p-6 rounded-2xl border border-hairline bg-bg-primary flex flex-col gap-5 my-8">
			<div class="flex items-center justify-between pb-3 border-b border-hairline">
				<h3 class="text-[16px] font-bold text-text-primary">
					{editingRuleId ? 'Edit Preset CPNT' : 'Tambah Preset CPNT Baru'}
				</h3>
				<button type="button" on:click={() => isModalOpen = false} class="text-text-muted hover:text-text-primary p-1">✕</button>
			</div>

			<div class="flex flex-col gap-4">
				<div class="flex flex-col gap-1.5">
					<label for="rule-name-input" class="text-[13px] font-medium text-text-secondary">Nama Preset (Wajib)</label>
					<input
						id="rule-name-input"
						type="text"
						bind:value={formName}
						placeholder="Contoh: Skincare Pria Anti-Insecure"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-border-strong transition-colors"
					/>
				</div>

				<div class="flex flex-col gap-1.5">
					<label for="rule-persona-input" class="text-[13px] font-medium text-text-secondary">C — Persona Identitas & Efek Malu</label>
					<textarea
						id="rule-persona-input"
						bind:value={formPersonaC}
						placeholder="Contoh: Cowok kantoran usia 25-30 tahun yang sering malu mukanya kusam saat meeting"
						rows="2"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-border-strong transition-colors resize-none"
					></textarea>
				</div>

				<div class="flex flex-col gap-1.5">
					<label for="rule-pain-input" class="text-[13px] font-medium text-text-secondary">P — Sudut Pandang Masalah & Kesalahan Masa Lalu</label>
					<textarea
						id="rule-pain-input"
						bind:value={formPainAngleP}
						placeholder="Contoh: Kebiasaan cuci muka asal pake sabun mandi yang bikin skin barrier rusak"
						rows="2"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-border-strong transition-colors resize-none"
					></textarea>
				</div>

				<div class="flex flex-col gap-1.5">
					<label for="rule-auth-input" class="text-[13px] font-medium text-text-secondary">N — Kutipan Figur Otoritas</label>
					<input
						id="rule-auth-input"
						type="text"
						bind:value={formAuthorityN}
						placeholder="Contoh: Temen gue dokter kulit bilang..."
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-border-strong transition-colors"
					/>
				</div>

				<div class="flex flex-col gap-1.5">
					<label for="rule-tone-input" class="text-[13px] font-medium text-text-secondary">Instruksi Gaya Bahasa & Tone</label>
					<input
						id="rule-tone-input"
						type="text"
						bind:value={formToneInstructions}
						placeholder="Contoh: Santai, jujur, to the point, bahasa gaul Jakarta"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-3.5 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-border-strong transition-colors"
					/>
				</div>
			</div>

			<div class="flex items-center justify-end gap-3 pt-3 border-t border-hairline">
				<button
					type="button"
					on:click={() => isModalOpen = false}
					class="px-4 py-2 rounded-full border border-hairline text-[13px] font-semibold text-text-secondary hover:bg-bg-hover"
				>
					Batal
				</button>
				<button
					type="button"
					on:click={handleSave}
					disabled={isSaving || !formName.trim()}
					class="px-4 py-2 rounded-full bg-accent-primary text-bg-primary text-[13px] font-semibold hover:opacity-90 disabled:opacity-50"
				>
					{isSaving ? 'Menyimpan...' : 'Simpan Preset'}
				</button>
			</div>
		</div>
	</div>
{/if}
