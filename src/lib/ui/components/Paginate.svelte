<script lang="ts">
	interface Props {
		page: number;
		pages: number;
		onchange: (page: number) => void;
	}

	let { page, pages, onchange }: Props = $props();

	const isFirst = $derived(page === 1);
	const isLast = $derived(page === pages);
</script>

<div class="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3">
	<div class="text-sm text-gray-700">
		Page <span class="font-medium">{page}</span> of <span class="font-medium">{pages}</span>
	</div>
	<div class="flex gap-2">
		<button
			disabled={isFirst}
			onclick={() => onchange(page - 1)}
			class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
		>
			Previous
		</button>
		<button
			disabled={isLast}
			onclick={() => onchange(page + 1)}
			class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
		>
			Next
		</button>
	</div>
</div>
