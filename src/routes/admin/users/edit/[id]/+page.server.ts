import { json, error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getUserById } from '$lib/server/services/user.service';
import { getAllRoles } from '$lib/server/services/role.service';
import { getAllGroups } from '$lib/server/services/group.service';

function checkAdmin(locals: any): void {
	const user = locals?.user;
	if (!user) {
		throw error(401, { message: 'Unauthorized' });
	}
	if (!user.roles?.includes('admin')) {
		throw error(403, { message: 'Admin access required' });
	}
}

export const load: PageServerLoad = async ({ params, locals }) => {
	checkAdmin(locals);

	const user = await getUserById(params.id);

	if (!user) {
		throw error(404, 'User not found');
	}

	const [roles, groups] = await Promise.all([getAllRoles(), getAllGroups()]);

	return {
		user,
		roles,
		groups
	};
};
