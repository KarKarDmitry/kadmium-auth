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

<div class="flex items-center gap-3">
	<button
		type="button"
		role="switch"
		aria-checked={checked}
		{disabled}
		onclick={() => {
			checked = !checked;
			onchange?.(new Event('change'));
		}}
		class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors {checked
			? 'bg-blue-600'
			: 'bg-gray-200'} {disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}"
	>
		<span
			class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform {checked
				? 'translate-x-6'
				: 'translate-x-1'}"
		></span>
	</button>
	{#if label}
		<label for={id} class="text-sm text-gray-700">{label}</label>
	{/if}
</div>
