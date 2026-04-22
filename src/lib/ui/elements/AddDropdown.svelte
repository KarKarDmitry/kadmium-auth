<script lang="ts">
	interface Option {
		id: string;
		name: string;
	}

	interface Props {
		selected: string[];
		options: Option[];
		label?: string;
		onadd: (id: string) => void;
	}

	let { selected, options, label = '+ Добавить', onadd }: Props = $props();

	let search = $state('');
	let isOpen = $state(false);

	const unselectedOptions = $derived(
		options
			.filter(o => !selected.includes(o.id))
			.filter(o => o.name.toLowerCase().includes(search.toLowerCase()))
			.sort((a, b) => a.name.localeCompare(b.name))
	);

	function add(id: string) {
		onadd(id);
		search = '';
		isOpen = false;
	}

	function toggle() {
		isOpen = !isOpen;
		if (!isOpen) search = '';
	}
</script>

<div class="relative">
	<button
		type="button"
		class="text-sm text-blue-600 hover:text-blue-800"
		onclick={toggle}
		disabled={unselectedOptions.length === 0}
	>
		{label}
	</button>

	{#if isOpen && unselectedOptions.length > 0}
		<div class="absolute z-10 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg">
			<input
				type="text"
				bind:value={search}
				placeholder="Поиск..."
				class="w-full px-3 py-2 border-b border-gray-200 text-sm"
			/>
			<div class="max-h-40 overflow-y-auto">
				{#each unselectedOptions as option}
					<button
						type="button"
						class="w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
						onclick={() => add(option.id)}
					>
						{option.name}
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>