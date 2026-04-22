<script lang="ts">
	interface Option {
		id: string;
		name: string;
	}

	interface Props {
		value: string;
		options: Option[];
		placeholder?: string;
		onchange: (id: string) => void;
		allowClear?: boolean;
	}

	let { value, options, placeholder = 'Выберите...', onchange, allowClear = true }: Props = $props();

	let search = $state('');
	let isOpen = $state(false);

	const filteredOptions = $derived(
		options
			.filter(o => o.name.toLowerCase().includes(search.toLowerCase()))
			.sort((a, b) => a.name.localeCompare(b.name))
	);

	const selectedOption = $derived(options.find(o => o.id === value));

	function select(id: string) {
		onchange(id);
		search = '';
		isOpen = false;
	}

	function clear() {
		onchange('');
		search = '';
		isOpen = false;
	}
</script>

<div class="relative">
	<button
		type="button"
		class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-left text-sm"
		onclick={() => isOpen = !isOpen}
	>
		{selectedOption?.name || placeholder}
		<span class="float-right">▼</span>
	</button>

	{#if isOpen}
		<div class="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg">
			<input
				type="text"
				bind:value={search}
				{placeholder}
				class="w-full px-3 py-2 border-b border-gray-200 text-sm"
			/>
			<div class="max-h-40 overflow-y-auto">
				{#if allowClear && value}
					<button
						type="button"
						class="w-full px-3 py-2 text-left text-sm text-gray-400 hover:bg-gray-100"
						onclick={clear}
					>
						—
					</button>
				{/if}
				{#each filteredOptions as option}
					<button
						type="button"
						class="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 {option.id === value ? 'bg-gray-50' : ''}"
						onclick={() => select(option.id)}
					>
						{option.name}
					</button>
				{/each}
				{#if filteredOptions.length === 0}
					<div class="px-3 py-2 text-sm text-gray-400">Нет результатов</div>
				{/if}
			</div>
		</div>
	{/if}
</div>