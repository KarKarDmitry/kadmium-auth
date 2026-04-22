<script lang="ts">
	interface Option {
		value: string;
		label: string;
	}

	interface Props {
		options: Option[];
		value?: string;
		placeholder?: string;
		disabled?: boolean;
		required?: boolean;
		name?: string;
		id?: string;
		onchange?: (e: Event) => void;
	}

	let {
		options,
		value = $bindable(''),
		placeholder = 'Select an option',
		disabled = false,
		required = false,
		name = '',
		id = name,
		onchange
	}: Props = $props();
</script>

<select
	{name}
	{id}
	{disabled}
	{required}
	bind:value
	{onchange}
	class="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100"
>
	{#if placeholder}
		<option value="" disabled>{placeholder}</option>
	{/if}
	{#each options as option}
		<option value={option.value}>{option.label}</option>
	{/each}
</select>
