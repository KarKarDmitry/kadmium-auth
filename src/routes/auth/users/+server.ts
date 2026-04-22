import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getClusterKeyFromRequest } from '$lib/server/middleware/cluster-key.middleware';
import { getUserList } from '$lib/server/services/user.service';
import { CLUSTER_KEY } from '$lib/server/utils/constants';
import { UnauthorizedError } from '$lib/server/utils/errors';

export const GET: RequestHandler = async ({ request }) => {
	try {
		const key = getClusterKeyFromRequest({ request } as any);

		if (!key || key !== CLUSTER_KEY) {
			throw new UnauthorizedError('Invalid cluster_key');
		}

		const users = await getUserList();

		return json({
			success: true,
			data: users
		});
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};
