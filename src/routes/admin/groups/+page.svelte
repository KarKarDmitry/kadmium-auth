<script lang="ts">
	import type { PageData } from './$types';
	import Button from '$lib/ui/components/Button.svelte';
	import Badge from '$lib/ui/components/Badge.svelte';
	import PageHeader from '$lib/ui/layout/PageHeader.svelte';

	let { data }: { data: PageData } = $props();
</script>

<PageHeader title="Groups" description="Manage user groups">
	<a href="/admin/groups/create">
		<Button variant="primary">Create Group</Button>
	</a>
</PageHeader>

<div class="overflow-hidden rounded-lg border border-gray-200 bg-white shadow">
	<table class="min-w-full divide-y divide-gray-200">
		<thead class="bg-gray-50">
			<tr>
				<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
				<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
				<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Members</th>
				<th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
			</tr>
		</thead>
		<tbody class="divide-y divide-gray-200 bg-white">
			{#each data.groups as group}
				<tr class="hover:bg-gray-50">
					<td class="px-6 py-4 whitespace-nowrap">
						<div class="text-sm font-medium text-gray-900">{group.name}</div>
					</td>
					<td class="px-6 py-4">
						<div class="text-sm text-gray-500">{group.description || '-'}</div>
					</td>
					<td class="px-6 py-4 whitespace-nowrap">
						<Badge variant="default" text="{group.userCount} members" />
					</td>
					<td class="px-6 py-4 text-right text-sm whitespace-nowrap">
						<a href="/admin/groups/edit/{group.id}" class="mr-4 text-blue-600 hover:text-blue-900"
							>Edit</a
						>
						<button
							class="text-red-600 hover:text-red-900"
							onclick={async () => {
								if (confirm('Delete this group?')) {
									await fetch(`/admin/groups/${group.id}`, { method: 'DELETE' });
									location.reload();
								}
							}}>Delete</button
						>
					</td>
				</tr>
			{:else}
				<tr>
					<td colspan="4" class="px-6 py-12 text-center text-gray-500">No groups found</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
