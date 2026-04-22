<script lang="ts">
	interface Props {
		label?: string;
		checked?: boolean;
		disabled?: boolean;
		name?: string;
		id?: string;
		onchange?: (e: Event) => void;
	}

	let {
		label,
		checked = $bindable(false),
		disabled = false,
		name = '',
		id = name,
		onchange
	}: Props = $props();
</script>

<div class="flex items-center gap-2">
	<input
		type="checkbox"
		{name}
		{id}
		{disabled}
		bind:checked
		{onchange}
		class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
	/>
	{#if label}
		<label for={id} class="text-sm text-gray-700">{label}</label>
	{/if}
</div>
