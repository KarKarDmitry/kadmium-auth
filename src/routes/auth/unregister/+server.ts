import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { unregisterAppSchema } from '$lib/server/utils/validators';
import { CLUSTER_KEY } from '$lib/server/utils/constants';
import { unregisterApp } from '$lib/server/services/app.service';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const result = unregisterAppSchema.safeParse(body);

		if (!result.success) {
			throw new Error(result.error.errors[0].message);
		}

		const { app_id, cluster_key } = result.data;

		if (cluster_key !== CLUSTER_KEY) {
			throw new Error('Invalid cluster_key');
		}

		await unregisterApp(app_id);

		return json({ success: true, message: 'Application unregistered' });
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};
