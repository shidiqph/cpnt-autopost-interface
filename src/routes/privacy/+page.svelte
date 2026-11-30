<script>
	import { onMount } from 'svelte'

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
</script>

<svelte:head>
	<title>Privacy Policy | CPNT AutoPost</title>
	<meta name="description" content="Privacy Policy for CPNT AutoPost service and Meta Threads integration." />
</svelte:head>

<div class="min-h-screen bg-white dark:bg-[#0A0A0A] text-[#111111] dark:text-[#EEEEEE] font-sans transition-colors duration-200">
	<!-- Top Navigation -->
	<header class="border-b border-neutral-200 dark:border-neutral-800 sticky top-0 bg-white/90 dark:bg-[#0A0A0A]/90 backdrop-blur z-20">
		<div class="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
			<a href="/" class="flex items-center gap-3 group">
				<div class="w-8 h-8 bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm tracking-tighter">
					CP
				</div>
				<span class="font-bold tracking-tight text-base group-hover:opacity-80 transition-opacity">
					CPNT AutoPost
				</span>
			</a>

			<div class="flex items-center gap-4">
				<button
					type="button"
					on:click={toggleTheme}
					class="p-2 border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors text-xs font-mono"
					aria-label="Toggle Theme"
				>
					{isDark ? 'LIGHT' : 'DARK'}
				</button>
				<a
					href="/login"
					class="text-xs font-semibold uppercase tracking-wider px-3 py-2 border border-black dark:border-white bg-black dark:bg-white text-white dark:text-black hover:opacity-90 transition-opacity"
				>
					Masuk / Login
				</a>
			</div>
		</div>
	</header>

	<!-- Main Content -->
	<main class="max-w-4xl mx-auto px-6 py-12">
		<article class="prose prose-neutral dark:prose-invert max-w-none">
			<div class="border-b border-neutral-200 dark:border-neutral-800 pb-6 mb-8">
				<p class="text-xs font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mb-2">Legal & Compliance</p>
				<h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight">Kebijakan Privasi (Privacy Policy)</h1>
				<p class="text-sm text-neutral-500 dark:text-neutral-400 mt-2">
					Terakhir diperbarui: 30 November 2026 • Berlaku efektif sejak peluncuran layanan.
				</p>
			</div>

			<section class="space-y-8 text-sm sm:text-base leading-relaxed">
				<div>
					<h2 class="text-xl font-bold tracking-tight mb-3">1. Pendahuluan</h2>
					<p class="text-neutral-700 dark:text-neutral-300">
						Selamat datang di <strong>CPNT AutoPost</strong> ("Layanan", "kami"). Kami berkomitmen untuk melindungi dan menghormati privasi Anda. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, menyimpan, dan melindungi informasi pribadi Anda saat menggunakan aplikasi kami untuk mengotomatisasi pembuatan dan penjadwalan konten ke platform <strong>Meta Threads</strong>.
					</p>
				</div>

				<div>
					<h2 class="text-xl font-bold tracking-tight mb-3">2. Data yang Kami Kumpulkan</h2>
					<p class="text-neutral-700 dark:text-neutral-300 mb-2">
						Untuk menyediakan fungsionalitas otomatisasi, kami mengumpulkan data seminimal mungkin (data minimization):
					</p>
					<ul class="list-disc pl-6 space-y-2 text-neutral-700 dark:text-neutral-300">
						<li><strong>Informasi Akun Pengguna:</strong> Alamat email dan kata sandi yang di-hash secara aman menggunakan algoritma <code>bcrypt</code>.</li>
						<li><strong>Data Akun Meta Threads:</strong> Threads User ID publik, nama pengguna (username), dan foto profil publik yang diberikan melalui izin otorisasi resmi Meta Threads API.</li>
						<li><strong>Token Akses OAuth:</strong> Token akses jangka panjang (*long-lived access token*) yang diperlukan untuk mempublikasikan konten atas nama Anda. Token ini disimpan dalam database dengan <strong>enkripsi AES-256-GCM</strong>.</li>
						<li><strong>Konten yang Dihasilkan:</strong> Draf teks caption dengan formula CPNT, tautan afiliasi Shopee yang Anda masukkan, dan gambar banner yang dibuat untuk keperluan posting.</li>
					</ul>
				</div>

				<div>
					<h2 class="text-xl font-bold tracking-tight mb-3">3. Tujuan Penggunaan Data & Izin Meta API</h2>
					<p class="text-neutral-700 dark:text-neutral-300 mb-2">
						Aplikasi kami meminta izin resmi Meta Threads API berikut:
					</p>
					<ul class="list-disc pl-6 space-y-2 text-neutral-700 dark:text-neutral-300">
						<li><code>threads_basic</code>: Untuk memverifikasi identitas profil Threads Anda dan menampilkan akun terhubung pada antarmuka pengguna.</li>
						<li><code>threads_content_publish</code>: Khusus digunakan untuk menerbitkan thread berisi teks dan media sesuai jadwal posting otomatis yang Anda tentukan sendiri.</li>
					</ul>
					<p class="text-neutral-700 dark:text-neutral-300 mt-3">
						Kami <strong>TIDAK PERNAH</strong> menjual, menyewakan, atau membagikan data pribadi maupun token akses Anda kepada pihak ketiga untuk keperluan periklanan atau monetisasi data.
					</p>
				</div>

				<div>
					<h2 class="text-xl font-bold tracking-tight mb-3">4. Keamanan dan Enkripsi Data</h2>
					<p class="text-neutral-700 dark:text-neutral-300">
						Seluruh komunikasi data antara peramban Anda, server kami, dan Meta Graph API dienkripsi menggunakan protokol <strong>HTTPS/TLS</strong> standar industri. Token akses pengguna tidak pernah disimpan dalam format teks biasa (*plaintext*); setiap token dienkripsi secara simetris dengan kunci 256-bit sebelum dimasukkan ke dalam database cloud PostgreSQL.
					</p>
				</div>

				<div>
					<h2 class="text-xl font-bold tracking-tight mb-3">5. Penghapusan Data Pengguna (User Data Deletion)</h2>
					<p class="text-neutral-700 dark:text-neutral-300 mb-2">
						Sesuai dengan pedoman Meta Platform Policy, Anda memiliki hak penuh untuk meminta penghapusan seluruh data akun Anda kapan saja melalui langkah berikut:
					</p>
					<ol class="list-decimal pl-6 space-y-2 text-neutral-700 dark:text-neutral-300">
						<li><strong>Memutuskan Akun Threads:</strong> Buka halaman <em>Kelola Akun</em> di dashboard CPNT AutoPost dan klik tombol <em>Putuskan / Disconnect</em>. Tindakan ini akan langsung menghapus token akses dan data profil dari basis data kami.</li>
						<li><strong>Mencabut Akses di Aplikasi Threads:</strong> Anda dapat mencabut otorisasi langsung dari aplikasi Threads pada menu <em>Settings &rarr; Account &rarr; Website permissions</em>.</li>
						<li><strong>Permintaan Penghapusan Menyeluruh:</strong> Anda dapat mengirimkan permintaan penghapusan akun dan seluruh konten tersimpan melalui email ke pengembang kami di bawah ini. Permintaan akan diproses maksimal dalam 3x24 jam kerja.</li>
					</ol>
				</div>

				<div>
					<h2 class="text-xl font-bold tracking-tight mb-3">6. Perubahan pada Kebijakan Privasi</h2>
					<p class="text-neutral-700 dark:text-neutral-300">
						Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu untuk menyesuaikan dengan perubahan fitur atau peraturan hukum. Pembaruan akan diumumkan dengan mengubah tanggal "Terakhir diperbarui" di bagian atas halaman ini.
					</p>
				</div>

				<div class="border-t border-neutral-200 dark:border-neutral-800 pt-6">
					<h2 class="text-xl font-bold tracking-tight mb-3">7. Kontak & Pertanyaan</h2>
					<p class="text-neutral-700 dark:text-neutral-300">
						Jika Anda memiliki pertanyaan mengenai Kebijakan Privasi ini atau penanganan data di CPNT AutoPost, silakan hubungi kami melalui:
					</p>
					<div class="mt-3 p-4 border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 font-mono text-xs space-y-1">
						<p><strong>Aplikasi:</strong> CPNT AutoPost</p>
						<p><strong>Pengembang:</strong> Shidiq Permana Hadi</p>
						<p><strong>Email Kontak:</strong> support@threads.local (atau melalui repository resmi GitHub: github.com/shidiqph/cpnt-autopost-interface)</p>
					</div>
				</div>
			</section>
		</article>
	</main>

	<!-- Footer -->
	<footer class="border-t border-neutral-200 dark:border-neutral-800 py-8 mt-16 text-center text-xs text-neutral-500">
		<div class="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
			<p>&copy; 2026 CPNT AutoPost. All rights reserved.</p>
			<div class="flex items-center gap-6">
				<a href="/privacy" class="hover:underline font-medium text-black dark:text-white">Privacy Policy</a>
				<a href="/login" class="hover:underline">Login</a>
				<a href="/register" class="hover:underline">Register</a>
			</div>
		</div>
	</footer>
</div>
