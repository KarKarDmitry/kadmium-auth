import type { PageServerLoad } from './$types';
import { getAllUsers } from '$lib/server/services/user.service';

export const load: PageServerLoad = async ({ url }) => {
	const page = parseInt(url.searchParams.get('page') || '1');
	const limit = 50;
	const search = url.searchParams.get('search') || undefined;

	const result = await getAllUsers({ page, limit, search });

	return {
		users: result.data,
		pagination: {
			total: result.total,
			page: result.page,
			limit: result.limit,
			pages: result.pages
		}
	};
};
