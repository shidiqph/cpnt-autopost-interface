<script>
	import '../../app.css'
	import Sidebar from '$lib/components/Sidebar.svelte'
</script>

<div class="flex min-h-screen bg-bg-primary text-text-primary">
	<!-- Left Rail Sidebar -->
	<Sidebar />

	<!-- Main Content Area -->
	<main class="flex-1 min-w-0 pb-20 md:pb-8">
		<slot />
	</main>
</div>
