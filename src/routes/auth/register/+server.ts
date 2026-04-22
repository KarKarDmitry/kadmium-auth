import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { registerAppSchema } from '$lib/server/utils/validators';
import { CLUSTER_KEY } from '$lib/server/utils/constants';
import { registerApp } from '$lib/server/services/app.service';
import { generateAccessToken, generateRefreshToken } from '$lib/server/auth/jwt';
import { ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL } from '$lib/server/utils/constants';
import { ConflictError, UnauthorizedError } from '$lib/server/utils/errors';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const result = registerAppSchema.safeParse(body);

		if (!result.success) {
			throw new ConflictError(result.error.errors[0].message);
		}

		const { app_id, callback_url, cluster_key } = result.data;

		if (cluster_key !== CLUSTER_KEY) {
			throw new UnauthorizedError('Invalid cluster_key');
		}

		const accessKey = crypto.randomUUID();
		const refreshKey = crypto.randomUUID();

		const app = await registerApp({
			appId: app_id,
			callbackUrl: callback_url,
			clusterName: 'default',
			accessKey,
			refreshKey
		});

		return json({
			success: true,
			data: {
				app_id: app.appId,
				access_key: accessKey,
				refresh_key: refreshKey,
				expires_in: ACCESS_TOKEN_TTL
			}
		});
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};
