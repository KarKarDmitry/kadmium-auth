<script lang="ts">
	import type { Snippet } from 'svelte';

	interface NavItem {
		href: string;
		label: string;
		icon?: string;
	}

	interface Props {
		items: NavItem[];
		currentPath: string;
		children: Snippet;
	}

	let { items, currentPath, children }: Props = $props();
</script>

<aside class="min-h-screen w-64 bg-gray-900 text-white">
	<nav class="space-y-1 p-4">
		{#each items as item}
			<a
				href={item.href}
				class="flex items-center gap-3 rounded-md px-3 py-2 transition-colors {currentPath ===
				item.href
					? 'bg-gray-800'
					: 'hover:bg-gray-800'}"
			>
				{item.label}
			</a>
		{/each}
	</nav>
</aside>
