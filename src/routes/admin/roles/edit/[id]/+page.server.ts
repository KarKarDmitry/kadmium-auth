import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getRoleById } from '$lib/server/services/role.service';

export const load: PageServerLoad = async ({ params }) => {
	const role = await getRoleById(params.id);

	if (!role) {
		throw error(404, 'Role not found');
	}

	return { role };
};
