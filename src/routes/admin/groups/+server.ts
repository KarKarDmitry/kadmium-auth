import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createGroup, getAllGroups } from '$lib/server/services/group.service';
import { createGroupSchema } from '$lib/server/utils/validators';

function checkAdmin(locals: any): void {
	const user = locals?.user;
	if (!user) {
		throw error(401, { message: 'Unauthorized' });
	}
	if (!user.roles?.includes('admin')) {
		throw error(403, { message: 'Admin access required' });
	}
}

export const POST: RequestHandler = async ({ request, locals }) => {
	try {
		checkAdmin(locals);

		const body = await request.json();
		const result = createGroupSchema.safeParse(body);

		if (!result.success) {
			throw new Error(result.error.errors[0].message);
		}

		const group = await createGroup(result.data);

		return json({ success: true, data: group }, { status: 201 });
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};

export const GET: RequestHandler = async ({ locals }) => {
	try {
		checkAdmin(locals);

		const groups = await getAllGroups();

		return json({
			success: true,
			data: groups
		});
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};
