<script lang="ts">
	import type { PageData } from './$types';
	import Input from '$lib/ui/components/Input.svelte';
	import Button from '$lib/ui/components/Button.svelte';
	import Badge from '$lib/ui/components/Badge.svelte';
	import Paginate from '$lib/ui/components/Paginate.svelte';
	import PageHeader from '$lib/ui/layout/PageHeader.svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';

	let { data }: { data: PageData } = $props();

	let search = $state('');
	let page = $state(1);
	let loading = $state(false);

	async function handleSearch() {
		loading = true;
		const params = new SvelteURLSearchParams();
		params.set('page', '1');
		if (search) params.set('search', search);
		window.location.href = `/admin/users?${params.toString()}`;
	}

	async function handlePageChange(newPage: number) {
		loading = true;
		const params = new SvelteURLSearchParams();
		params.set('page', String(newPage));
		if (search) params.set('search', search);
		window.location.href = `/admin/users?${params.toString()}`;
	}
</script>

<PageHeader title="Users" description="Manage user accounts">
	<a href="/admin/users/create">
		<Button variant="primary">Create User</Button>
	</a>
</PageHeader>

<div class="space-y-4">
	<div class="flex gap-4">
		<form
			onsubmit={(e) => {
				e.preventDefault();
				handleSearch();
			}}
			class="max-w-md flex-1"
		>
			<Input type="search" placeholder="Search users..." bind:value={search} />
		</form>
	</div>

	<div class="overflow-hidden rounded-lg border border-gray-200 bg-white shadow">
		<table class="min-w-full divide-y divide-gray-200">
			<thead class="bg-gray-50">
				<tr>
					<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Username</th>
					<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
					<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
					<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Roles</th>
					<th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-gray-200 bg-white">
				{#each data.users as user}
					<tr class="hover:bg-gray-50">
						<td class="px-6 py-4 whitespace-nowrap">
							<div class="text-sm font-medium text-gray-900">{user.username}</div>
						</td>
						<td class="px-6 py-4 whitespace-nowrap">
							<div class="text-sm text-gray-500">{user.email}</div>
						</td>
						<td class="px-6 py-4 whitespace-nowrap">
							<Badge
								variant={user.isActive ? 'success' : 'default'}
								text={user.isActive ? 'Active' : 'Inactive'}
							/>
						</td>
						<td class="px-6 py-4 whitespace-nowrap">
							<div class="flex gap-1">
								{#each user.roles as role}
									<Badge variant="default" text={role.name} />
								{/each}
							</div>
						</td>
						<td class="px-6 py-4 text-right text-sm whitespace-nowrap">
							<a href="/admin/users/edit/{user.id}" class="mr-4 text-blue-600 hover:text-blue-900"
								>Edit</a
							>
							<button
								class="text-red-600 hover:text-red-900"
								onclick={async () => {
									if (confirm('Delete this user?')) {
										await fetch(`/admin/users/${user.id}`, { method: 'DELETE' });
										location.reload();
									}
								}}>Delete</button
							>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="5" class="px-6 py-12 text-center text-gray-500">No users found</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	{#if data.pagination && data.pagination.pages > 1}
		<Paginate
			page={data.pagination.page}
			pages={data.pagination.pages}
			onchange={handlePageChange}
		/>
	{/if}
</div>
