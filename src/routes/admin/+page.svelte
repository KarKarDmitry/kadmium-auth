<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<div>
	<h1 class="mb-6 text-2xl font-bold text-gray-900">Dashboard</h1>

	<div class="grid grid-cols-1 gap-6 md:grid-cols-3">
		<div class="rounded-lg border border-gray-200 bg-white p-6 shadow">
			<div class="text-sm font-medium text-gray-500">Total Users</div>
			<div class="mt-2 text-3xl font-bold text-gray-900">{data.stats?.totalUsers || 0}</div>
		</div>

		<div class="rounded-lg border border-gray-200 bg-white p-6 shadow">
			<div class="text-sm font-medium text-gray-500">Total Roles</div>
			<div class="mt-2 text-3xl font-bold text-gray-900">{data.stats?.totalRoles || 0}</div>
		</div>

		<div class="rounded-lg border border-gray-200 bg-white p-6 shadow">
			<div class="text-sm font-medium text-gray-500">Total Groups</div>
			<div class="mt-2 text-3xl font-bold text-gray-900">{data.stats?.totalGroups || 0}</div>
		</div>
	</div>
</div>
