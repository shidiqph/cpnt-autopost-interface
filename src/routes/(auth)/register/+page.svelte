<script>
	import { authApi } from '$lib/api.js'
	import { onMount } from 'svelte'

	let email = ''
	let password = ''
	let confirmPassword = ''
	let errorMessage = ''
	let isLoading = false
	let isDark = false

	onMount(() => {
		isDark = document.documentElement.classList.contains('dark') ||
			(!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
		updateTheme()
	})

	function toggleTheme() {
		isDark = !isDark
		updateTheme()
	}

	function updateTheme() {
		if (isDark) {
			document.documentElement.classList.add('dark')
			localStorage.setItem('theme', 'dark')
		} else {
			document.documentElement.classList.remove('dark')
			localStorage.setItem('theme', 'light')
		}
	}

	async function handleSubmit() {
		errorMessage = ''
		if (!email || !password) {
			errorMessage = 'Email dan password wajib diisi.'
			return
		}
		if (password.length < 6) {
			errorMessage = 'Password minimal harus 6 karakter.'
			return
		}
		if (password !== confirmPassword) {
			errorMessage = 'Konfirmasi password tidak cocok.'
			return
		}

		isLoading = true
		try {
			await authApi.register(email, password)
			window.location.href = '/composer'
		} catch (err) {
			errorMessage = err.message || 'Gagal mendaftar. Email mungkin sudah terdaftar.'
		} finally {
			isLoading = false
		}
	}
</script>

<svelte:head>
	<title>Daftar — CPNT AutoPost</title>
</svelte:head>

<div class="min-h-screen w-full flex flex-col items-center justify-between p-6 bg-bg-primary text-text-primary transition-colors">
	<!-- Top Bar: Dark Mode Toggle -->
	<header class="w-full max-w-5xl flex items-center justify-end">
		<button
			type="button"
			on:click={toggleTheme}
			class="flex items-center gap-2 px-3 py-1.5 rounded-full border border-hairline text-[13px] font-medium text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors"
		>
			{#if isDark}
				<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
					<circle cx="12" cy="12" r="5" />
					<line x1="12" y1="1" x2="12" y2="3" />
					<line x1="12" y1="21" x2="12" y2="23" />
				</svg>
				<span>Light</span>
			{:else}
				<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
					<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
				</svg>
				<span>Dark</span>
			{/if}
		</button>
	</header>

	<!-- Main Content Box -->
	<main class="w-full max-w-[400px] flex flex-col items-center gap-8 my-auto">
		<!-- Signature Meta Threads Mark -->
		<div class="flex flex-col items-center gap-3">
			<div class="w-16 h-16 rounded-full flex items-center justify-center border border-hairline bg-bg-secondary">
				<svg class="w-9 h-9 text-text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 15a5 5 0 0 1-5-5 5 5 0 0 1 10 0v1a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-3a1 1 0 0 0-2 0v1a3 3 0 0 0 3 3 4 4 0 0 0 4-4 7 7 0 1 0-7 7" />
				</svg>
			</div>
			<div class="text-center">
				<h1 class="text-[22px] font-bold tracking-tight text-text-primary">Buat Akun Baru</h1>
				<p class="text-[13px] text-text-secondary mt-1">Mulai otomasi utas Shopee Affiliate Anda</p>
			</div>
		</div>

		<!-- Card Form Container -->
		<div class="w-full p-6 sm:p-8 rounded-3xl border border-hairline bg-bg-primary shadow-none flex flex-col gap-5">
			<!-- Segmented Tab: Masuk / Daftar -->
			<div class="grid grid-cols-2 p-1 bg-bg-secondary rounded-xl border border-hairline text-[13px] font-semibold">
				<a href="/login" class="py-1.5 text-center rounded-lg text-text-muted hover:text-text-primary transition-colors">
					Masuk
				</a>
				<span class="py-1.5 text-center rounded-lg bg-bg-primary text-text-primary border border-hairline shadow-sm">
					Daftar
				</span>
			</div>

			{#if errorMessage}
				<div class="p-3.5 rounded-xl text-[13px] text-status-danger bg-status-danger/10 border border-status-danger/20 leading-relaxed">
					{errorMessage}
				</div>
			{/if}

			<form on:submit|preventDefault={handleSubmit} class="flex flex-col gap-4">
				<div class="flex flex-col gap-1.5">
					<label for="reg-email" class="text-[13px] font-medium text-text-secondary">Email</label>
					<input
						id="reg-email"
						type="email"
						bind:value={email}
						placeholder="nama@domain.com"
						required
						autocomplete="email"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-4 py-3 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong focus:bg-bg-primary transition-all"
					/>
				</div>

				<div class="flex flex-col gap-1.5">
					<label for="reg-pass" class="text-[13px] font-medium text-text-secondary">Password</label>
					<input
						id="reg-pass"
						type="password"
						bind:value={password}
						placeholder="Minimal 6 karakter"
						required
						autocomplete="new-password"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-4 py-3 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong focus:bg-bg-primary transition-all"
					/>
				</div>

				<div class="flex flex-col gap-1.5">
					<label for="reg-confirm" class="text-[13px] font-medium text-text-secondary">Ulangi Password</label>
					<input
						id="reg-confirm"
						type="password"
						bind:value={confirmPassword}
						placeholder="Ketik ulang password"
						required
						autocomplete="new-password"
						class="w-full bg-bg-secondary border border-hairline rounded-xl px-4 py-3 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong focus:bg-bg-primary transition-all"
					/>
				</div>

				<button
					type="submit"
					disabled={isLoading}
					class="w-full py-3.5 px-6 mt-2 rounded-full font-semibold text-[14px] transition-all flex items-center justify-center gap-2 bg-accent-primary text-bg-primary hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
				>
					{#if isLoading}
						<svg class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
							<path d="M12 2a10 10 0 0 1 10 10" />
						</svg>
						<span>Memproses...</span>
					{:else}
						<span>Buat Akun</span>
					{/if}
				</button>
			</form>
		</div>

		<!-- Footer Helper -->
		<p class="text-[12px] text-text-muted text-center max-w-xs leading-normal">
			Dengan mendaftar, Anda menyetujui ketentuan otomasi konten Meta Threads.
		</p>
	</main>

	<!-- Page Bottom Footer -->
	<footer class="w-full max-w-5xl flex items-center justify-center gap-4 text-[12px] text-text-muted py-2">
		<span>CPNT AutoPost © 2026</span>
		<span>·</span>
		<a href="/privacy" class="hover:underline">Privacy Policy</a>
	</footer>
</div>
