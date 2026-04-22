<script lang="ts">
	interface Props {
		variant?: 'default' | 'success' | 'warning' | 'danger';
		text: string;
	}

	let { variant = 'default', text }: Props = $props();

	const variants = {
		default: 'bg-gray-100 text-gray-800',
		success: 'bg-green-100 text-green-800',
		warning: 'bg-yellow-100 text-yellow-800',
		danger: 'bg-red-100 text-red-800'
	};
</script>

<span
	class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium {variants[
		variant
	]}"
>
	{text}
</span>
