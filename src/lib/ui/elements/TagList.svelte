<script lang="ts">
	interface Tag {
		id: string;
		name: string;
	}

	interface Props {
		tags: Tag[];
		ontoggle: (id: string) => void;
		color?: 'blue' | 'green' | 'red' | 'gray';
	}

	let { tags, ontoggle, color = 'blue' }: Props = $props();

	const colors = {
		blue: 'bg-blue-100 text-blue-800',
		green: 'bg-green-100 text-green-800',
		red: 'bg-red-100 text-red-800',
		gray: 'bg-gray-100 text-gray-800'
	};
</script>

<div class="flex flex-wrap gap-2">
	{#each tags as tag}
		<span class="inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm {colors[color]}">
			{tag.name}
			<button type="button" class="hover:opacity-70" onclick={() => ontoggle(tag.id)}>
				<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
				</svg>
			</button>
		</span>
	{/each}

	{#if tags.length === 0}
		<span class="text-gray-400 text-sm">Нет</span>
	{/if}
</div>