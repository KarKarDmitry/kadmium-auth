import type { PageServerLoad } from './$types';
import { getAllRoles } from '$lib/server/services/role.service';

export const load: PageServerLoad = async () => {
	const roles = await getAllRoles();
	return { roles };
};
