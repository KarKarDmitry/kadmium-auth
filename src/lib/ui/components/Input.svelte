<script lang="ts">
	interface Props {
		type?: 'text' | 'email' | 'password' | 'number' | 'search';
		value?: string;
		placeholder?: string;
		disabled?: boolean;
		required?: boolean;
		name?: string;
		id?: string;
		class?: string;
		oninput?: (e: Event) => void;
		onchange?: (e: Event) => void;
	}

	let {
		type = 'text',
		value = $bindable(''),
		placeholder = '',
		disabled = false,
		required = false,
		name = '',
		id = name,
		class: className = '',
		oninput,
		onchange
	}: Props = $props();
</script>

<input
	{type}
	{name}
	{id}
	{placeholder}
	{disabled}
	{required}
	bind:value
	{oninput}
	{onchange}
	class="w-full rounded-md border border-gray-300 px-3 py-2 placeholder-gray-400 shadow-sm transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 {className}"
/>
