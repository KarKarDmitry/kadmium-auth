<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title?: string;
		children: Snippet;
	}

	let { title = 'Auth Service', children }: Props = $props();
</script>

<header class="sticky top-0 z-40 border-b border-gray-200 bg-white">
	<div class="flex items-center justify-between px-6 py-4">
		<div class="flex items-center gap-3">
			<svg class="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
				/>
			</svg>
			<span class="text-xl font-bold text-gray-900">{title}</span>
		</div>
		<div class="flex items-center gap-4">
			{@render children()}
		</div>
	</div>
</header>
