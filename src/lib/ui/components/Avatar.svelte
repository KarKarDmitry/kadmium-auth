<script lang="ts">
	interface Props {
		src?: string;
		name?: string;
		size?: 'sm' | 'md' | 'lg';
	}

	let { src, name = '', size = 'md' }: Props = $props();

	const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-12 w-12 text-base' };

	const initials = $derived(
		name
			.split(' ')
			.map((n) => n[0])
			.join('')
			.slice(0, 2)
			.toUpperCase()
	);
</script>

{#if src}
	<img {src} alt={name} class="rounded-full object-cover {sizes[size]}" />
{:else}
	<div
		class="flex items-center justify-center rounded-full bg-blue-500 font-medium text-white {sizes[
			size
		]}"
	>
		{initials}
	</div>
{/if}
