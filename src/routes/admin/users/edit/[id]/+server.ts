import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserById, updateUser, deleteUser } from '$lib/server/services/user.service';
import { updateUserSchema } from '$lib/server/utils/validators';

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

		const filteredBody: Record<string, unknown> = {};
		if (body.email) filteredBody.email = body.email;
		if (body.isActive !== undefined) filteredBody.isActive = body.isActive;
		if (body.password) filteredBody.password = body.password;
		if (body.roleIds) filteredBody.roleIds = body.roleIds;
		if (body.groupIds) filteredBody.groupIds = body.groupIds;

		const result = updateUserSchema.safeParse(filteredBody);

		if (!result.success) {
			throw error(400, { message: result.error.errors[0].message });
		}

		const user = await updateUser(params.id, result.data);

		return json({ success: true, data: user });
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
	try {
		checkAdmin(locals);

		await deleteUser(params.id);

		return json({ success: true, message: 'User deleted successfully' });
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};
