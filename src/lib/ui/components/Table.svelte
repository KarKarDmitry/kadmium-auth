<script lang="ts">
	interface Column {
		key: string;
		label: string;
		class?: string;
	}

	interface Props {
		columns: Column[];
		data: any[];
		emptyMessage?: string;
	}

	let { columns, data, emptyMessage = 'No data available' }: Props = $props();
</script>

<div class="overflow-x-auto">
	<table class="min-w-full divide-y divide-gray-200">
		<thead class="bg-gray-50">
			<tr>
				{#each columns as column (column.label)}
					<th
						class="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase {column.class}"
					>
						{column.label}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody class="divide-y divide-gray-200 bg-white">
			{#if data.length === 0}
				<tr>
					<td colspan={columns.length} class="px-6 py-12 text-center text-gray-500">
						{emptyMessage}
					</td>
				</tr>
			{:else}
				{#each data as row (row)}
					<tr class="hover:bg-gray-50">
						<slot {row} />
					</tr>
				{/each}
			{/if}
		</tbody>
	</table>
</div>
