import type { PageServerLoad } from './$types';
import { getAllUsers } from '$lib/server/services/user.service';
import { getAllRoles } from '$lib/server/services/role.service';
import { getAllGroups } from '$lib/server/services/group.service';

export const load: PageServerLoad = async () => {
	const [usersResult, roles, groups] = await Promise.all([
		getAllUsers({ limit: 1 }),
		getAllRoles(),
		getAllGroups()
	]);

	return {
		stats: {
			totalUsers: usersResult.total,
			totalRoles: roles.length,
			totalGroups: groups.length
		}
	};
};
