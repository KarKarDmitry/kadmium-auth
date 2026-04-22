<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label?: string;
		error?: string;
		required?: boolean;
		children: Snippet;
	}

	let { label, error, required = false, children }: Props = $props();
</script>

<div class="space-y-1">
	{#if label}
		<label class="block text-sm font-medium text-gray-700">
			{label}
			{#if required}
				<span class="text-red-500">*</span>
			{/if}
		</label>
	{/if}
	{@render children()}
	{#if error}
		<p class="text-sm text-red-600">{error}</p>
	{/if}
</div>
