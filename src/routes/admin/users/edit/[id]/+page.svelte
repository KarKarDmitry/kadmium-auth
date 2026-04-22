<script lang="ts">
	import type { PageData } from './$types';
	import Input from '$lib/ui/components/Input.svelte';
	import Button from '$lib/ui/components/Button.svelte';
	import FormField from '$lib/ui/elements/FormField.svelte';
	import TagInput from '$lib/ui/elements/TagInput.svelte';
	import SearchDropdown from '$lib/ui/elements/SearchDropdown.svelte';

	let { data }: { data: PageData } = $props();

	let email = $state(data.user?.email || '');
	let password = $state('');
	let isActive = $state(!!data.user?.isActive);
	let roles = $state(data.user?.roles || []);
	let groupId = $state<string>(data.user?.groups?.[0]?.id || '');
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
			const body: any = {};
			if (email) body.email = email;
			if (groupId) body.groupIds = [groupId];
			if (password) body.password = password;
			body.isActive = isActive;
			if (roles.length > 0) body.roleIds = roles.map((r: any) => r.id);

			const res = await fetch(`/admin/users/edit/${data.user?.id}`, {
				method: 'PUT',
				body: JSON.stringify(body)
			});

			const result = await res.json();

			if (!res.ok) {
				throw new Error(result.message || 'Failed to update user');
			}

			window.location.href = '/admin/users';
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : 'Failed to save';
			error = errorMessage;
			loading = false;
		}
	}
</script>

<div class="max-w-2xl">
	<h1 class="mb-6 text-2xl font-bold text-gray-900">Edit User</h1>

	<form onsubmit={handleSubmit} class="space-y-6 rounded-lg border border-gray-200 bg-white p-6 shadow">
		{#if error}
			<div class="rounded-md border border-red-200 bg-red-50 p-4">
				<p class="text-sm text-red-600">{error}</p>
			</div>
		{/if}

		<div class="rounded-md bg-gray-50 p-4">
			<p class="text-sm text-gray-600">
				Username: <span class="font-medium">{data.user?.username}</span>
			</p>
		</div>

		<FormField label="Email">
			<Input type="email" bind:value={email} placeholder="Enter email" />
		</FormField>

		<FormField label="New Password (leave blank to keep current)">
			<Input type="password" bind:value={password} placeholder="Enter new password" />
		</FormField>

		<FormField label="Status">
			<div class="flex items-center gap-3">
				<button
					type="button"
					role="switch"
					aria-checked={isActive}
					class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors {isActive ? 'bg-blue-600' : 'bg-gray-200'}"
					onclick={() => (isActive = !isActive)}
				>
					<span class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform {isActive ? 'translate-x-6' : 'translate-x-1'}"></span>
				</button>
				<span class="text-sm text-gray-700">{isActive ? 'Active' : 'Inactive'}</span>
			</div>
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
			<Button type="submit" {loading}>Update</Button>
			<a href="/admin/users" class="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200">
				Cancel
			</a>
		</div>
	</form>
</div>
