<script lang="ts">
	import type { PageData } from './$types';
	import Input from '$lib/ui/components/Input.svelte';
	import Button from '$lib/ui/components/Button.svelte';
	import FormField from '$lib/ui/elements/FormField.svelte';
	import TagInput from '$lib/ui/elements/TagInput.svelte';
	import SearchDropdown from '$lib/ui/elements/SearchDropdown.svelte';

	let { data }: { data: PageData } = $props();

	let username = $state('');
	let email = $state('');
	let password = $state('');
	let roles = $state<any[]>([]);
	let groupId = $state<string>('');
	let loading = $state(false);
	let error = $state('');

	function handleRolesChange(newRoles: any[]) {
		roles = newRoles;
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();
		loading = true;
		error = '';

		try {
			const body: any = { username, email, password, roleIds: roles.map(r => r.id) };
			if (groupId) body.groupIds = [groupId];

			const res = await fetch('/admin/users', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});

			const result = await res.json();

			if (!res.ok) {
				throw new Error(result.message || 'Failed to create user');
			}

			window.location.href = '/admin/users';
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : 'Failed to create user';
			error = errorMessage;
			loading = false;
		}
	}
</script>

<div class="max-w-2xl">
	<h1 class="mb-6 text-2xl font-bold text-gray-900">Create User</h1>

	<form onsubmit={handleSubmit} class="space-y-6 rounded-lg border border-gray-200 bg-white p-6 shadow">
		{#if error}
			<div class="rounded-md border border-red-200 bg-red-50 p-4">
				<p class="text-sm text-red-600">{error}</p>
			</div>
		{/if}

		<FormField label="Username" required>
			<Input type="text" bind:value={username} placeholder="Enter username" required />
		</FormField>

		<FormField label="Email" required>
			<Input type="email" bind:value={email} placeholder="Enter email" required />
		</FormField>

		<FormField label="Password" required>
			<Input type="password" bind:value={password} placeholder="Enter password" required />
		</FormField>

		<FormField label="Роли">
			<TagInput
				selected={roles}
				available={data.roles}
				onchange={handleRolesChange}
				placeholder="Добавить роль"
			/>
		</FormField>

		<FormField label="Группа">
			<SearchDropdown
				value={groupId}
				options={data.groups || []}
				placeholder="Выберите группу..."
				onchange={(id) => (groupId = id)}
			/>
		</FormField>

		<div class="flex gap-4">
			<Button type="submit" {loading}>Create</Button>
			<a href="/admin/users" class="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200">
				Cancel
			</a>
		</div>
	</form>
</div>