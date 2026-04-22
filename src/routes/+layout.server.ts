import type { LayoutServerLoad } from './$types';
import { initializeAdmin } from '$lib/server/services/init.service';

export const load: LayoutServerLoad = async () => {
	await initializeAdmin();
	return {};
};
