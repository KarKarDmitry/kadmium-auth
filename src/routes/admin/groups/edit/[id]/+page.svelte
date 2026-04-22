<script lang="ts">
	import type { PageData } from './$types';
	import Input from '$lib/ui/components/Input.svelte';
	import Button from '$lib/ui/components/Button.svelte';
	import FormField from '$lib/ui/elements/FormField.svelte';

	let { data }: { data: PageData } = $props();

	let name = $state(data.group?.name || '');
	let description = $state(data.group?.description || '');
	let loading = $state(false);
	let error = $state('');

	async function handleSubmit(e: Event) {
		e.preventDefault();
		loading = true;
		error = '';

		try {
			const res = await fetch(`/admin/groups/edit/${data.group?.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name, description })
			});

			const result = await res.json();

			if (!res.ok) {
				throw new Error(result.message || 'Failed to update group');
			}

			window.location.href = '/admin/groups';
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : 'Failed to save'; error = errorMessage;
			loading = false;
		}
	}
</script>

<div class="max-w-2xl">
	<h1 class="mb-6 text-2xl font-bold text-gray-900">Edit Group</h1>

	<form
		onsubmit={handleSubmit}
		class="space-y-6 rounded-lg border border-gray-200 bg-white p-6 shadow"
	>
		{#if error}
			<div class="rounded-md border border-red-200 bg-red-50 p-4">
				<p class="text-sm text-red-600">{error}</p>
			</div>
		{/if}

		<FormField label="Name" required>
			<Input type="text" bind:value={name} placeholder="Enter group name" required />
		</FormField>

		<FormField label="Description">
			<Input type="text" bind:value={description} placeholder="Enter description" />
		</FormField>

		<div class="flex gap-4">
			<Button type="submit" {loading}>Update</Button>
			<a
				href="/admin/groups"
				class="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
				>Cancel</a
			>
		</div>
	</form>
</div>
