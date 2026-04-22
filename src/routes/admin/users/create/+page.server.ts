import type { PageServerLoad } from './$types';
import { getAllRoles } from '$lib/server/services/role.service';
import { getAllGroups } from '$lib/server/services/group.service';

export const load: PageServerLoad = async () => {
	const [roles, groups] = await Promise.all([getAllRoles(), getAllGroups()]);
	return { roles, groups };
};