<script lang="ts">
	interface Role {
		id: string;
		name: string;
	}

	interface Props {
		selected: Role[];
		available: Role[];
		onchange: (roles: Role[]) => void;
	}

	let { selected, available, onchange }: Props = $props();

	let search = $state('');
	let isOpen = $state(false);

	const filteredRoles = $derived(
		available
			.filter(r => r.name.toLowerCase().includes(search.toLowerCase()))
			.sort((a, b) => a.name.localeCompare(b.name))
	);

	const unselectedRoles = $derived(
		filteredRoles.filter(r => !selected.some(s => s.id === r.id))
	);

	function addRole(role: Role) {
		onchange([...selected, role]);
		search = '';
		isOpen = false;
	}

	function removeRole(roleId: string) {
		onchange(selected.filter(r => r.id !== roleId));
	}
</script>

<div class="space-y-2">
	<div class="flex flex-wrap gap-2">
		{#each selected as role}
			<span class="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
				{role.name}
				<button type="button" class="text-blue-600 hover:text-blue-800" onclick={() => removeRole(role.id)}>
					<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</span>
		{/each}

		{#if selected.length === 0}
			<span class="text-gray-400 text-sm">Нет ролей</span>
		{/if}
	</div>

	<div class="relative">
		<button
			type="button"
			class="text-sm text-blue-600 hover:text-blue-800"
			onclick={() => isOpen = !isOpen}
		>
			+ Добавить роль
		</button>

		{#if isOpen && unselectedRoles.length > 0}
			<div class="absolute z-10 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg">
				<input
					type="text"
					bind:value={search}
					placeholder="Поиск..."
					class="w-full px-3 py-2 border-b border-gray-200 text-sm"
				/>
				<div class="max-h-40 overflow-y-auto">
					{#each unselectedRoles as role}
						<button
							type="button"
							class="w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
							onclick={() => addRole(role)}
						>
							{role.name}
						</button>
					{/each}
				</div>
			</div>
		{/if}
	</div>
</div>