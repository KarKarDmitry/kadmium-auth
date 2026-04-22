import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getRoleById, updateRole, deleteRole } from '$lib/server/services/role.service';
import { updateRoleSchema } from '$lib/server/utils/validators';

function checkAdmin(locals: any): void {
	const user = locals?.user;
	if (!user) {
		throw error(401, { message: 'Unauthorized' });
	}
	if (!user.roles?.includes('admin')) {
		throw error(403, { message: 'Admin access required' });
	}
}

export const PUT: RequestHandler = async ({ params, request, locals }) => {
	try {
		checkAdmin(locals);

		const body = await request.json();
		const result = updateRoleSchema.safeParse(body);

		if (!result.success) {
			throw error(400, { message: result.error.errors[0].message });
		}

		const role = await updateRole(params.id, result.data);

		return json({ success: true, data: role });
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
	try {
		checkAdmin(locals);

		await deleteRole(params.id);

		return json({ success: true, message: 'Role deleted successfully' });
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};