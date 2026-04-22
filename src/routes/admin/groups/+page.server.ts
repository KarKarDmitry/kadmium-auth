import type { PageServerLoad } from './$types';
import { getAllGroups } from '$lib/server/services/group.service';

export const load: PageServerLoad = async () => {
	const groups = await getAllGroups();
	return { groups };
};
