import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ cookies }) => {
	cookies.delete('auth_access_token', { path: '/' });
	cookies.delete('auth_refresh_token', { path: '/' });

	throw redirect(302, '/login');
};