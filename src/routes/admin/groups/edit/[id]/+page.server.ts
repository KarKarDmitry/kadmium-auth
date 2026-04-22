import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getGroupById } from '$lib/server/services/group.service';

export const load: PageServerLoad = async ({ params }) => {
	const group = await getGroupById(params.id);

	if (!group) {
		throw error(404, 'Group not found');
	}

	return { group };
};
