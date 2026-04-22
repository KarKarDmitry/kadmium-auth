<script lang="ts">
	interface Tag {
		id: string;
		name: string;
	}

	interface Props {
		selected: Tag[];
		available: Tag[];
		onchange: (tags: Tag[]) => void;
		placeholder?: string;
	}

	let { selected, available, onchange, placeholder = 'Добавить...' }: Props = $props();

	let search = $state('');
	let isOpen = $state(false);
	let containerRef: HTMLDivElement;

	$effect(() => {
		function handleClickOutside(e: MouseEvent) {
			if (containerRef && !containerRef.contains(e.target as Node)) {
				isOpen = false;
				search = '';
			}
		}
		document.addEventListener('click', handleClickOutside);
		return () => document.removeEventListener('click', handleClickOutside);
	});

	const unselected = $derived(
		available
			.filter(a => !selected.some(s => s.id === a.id))
			.filter(a => a.name.toLowerCase().includes(search.toLowerCase()))
			.sort((a, b) => a.name.localeCompare(b.name))
	);

	function remove(id: string) {
		onchange(selected.filter(t => t.id !== id));
	}

	function add(tag: Tag) {
		onchange([...selected, tag]);
		search = '';
		isOpen = false;
	}

	function toggle() {
		isOpen = !isOpen;
		if (!isOpen) search = '';
	}
</script>

<div class="space-y-2 flex flex-wrap gap-2">
	<div class="flex flex-wrap gap-2">
		{#each selected as tag}
			<span class="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
				{tag.name}
				<button type="button" class="text-blue-600 hover:text-blue-800" onclick={() => remove(tag.id)}>
					<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</span>
		{/each}
	</div>

	<div class="relative" bind:this={containerRef}>
		<button type="button" class="text-sm text-blue-600 hover:text-blue-800" onclick={toggle}>
			+ {placeholder}
		</button>

		{#if isOpen}
			<div class="absolute z-10 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg">
				<input
					type="text"
					bind:value={search}
					{placeholder}
					class="w-full px-3 py-2 border-b border-gray-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
					onclick={(e) => e.stopPropagation()}
				/>
				<div class="max-h-40 overflow-y-auto">
					{#each unselected as tag}
						<button
							type="button"
							class="w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
							onclick={(e) => { e.stopPropagation(); add(tag); }}
						>
							{tag.name}
						</button>
					{:else}
						<div class="px-3 py-2 text-sm text-gray-400">Нет доступных ролей</div>
					{/each}
				</div>
			</div>
		{/if}
	</div>
</div>
