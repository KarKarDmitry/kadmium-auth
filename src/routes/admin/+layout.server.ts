import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user as any;

	if (!user) {
		throw redirect(302, '/login?redirect=/admin');
	}

	if (!user.roles?.includes('admin')) {
		throw redirect(302, '/?error=Admin access required');
	}

	return { user };
};
