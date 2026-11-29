<script>
	import '../app.css'
	import { onMount } from 'svelte'

	onMount(() => {
		// Initialize theme from localStorage or system preference
		const isDark = localStorage.getItem('theme') === 'dark' ||
			(!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)

		if (isDark) {
			document.documentElement.classList.add('dark')
		} else {
			document.documentElement.classList.remove('dark')
		}
	})
</script>

<slot />
