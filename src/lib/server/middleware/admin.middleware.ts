import type { RequestEvent } from '@sveltejs/kit';
import { requireAuth, type AuthUser } from './auth.middleware';
import { ForbiddenError } from '../utils/errors';

export function requireAdmin(event: RequestEvent): AuthUser {
	const user = requireAuth(event);
	if (!user.roles.includes('admin')) {
		throw new ForbiddenError('Admin access required');
	}
	return user;
}

export function hasAdminRole(user: AuthUser): boolean {
	return user.roles.includes('admin');
}
