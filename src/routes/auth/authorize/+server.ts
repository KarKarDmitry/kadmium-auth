import { redirect, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAppById } from '$lib/server/services/app.service';
import { UnauthorizedError, ValidationError } from '$lib/server/utils/errors';

// Debug logging
const debug = (...args: any[]) => console.log('[AUTHORIZE DEBUG]', ...args);

export const GET: RequestHandler = async ({ url, cookies }) => {
	debug('Authorize request started');
	const appId = url.searchParams.get('app_id');
	const redirectUri = url.searchParams.get('redirect_uri');
	const state = url.searchParams.get('state');

	debug('Params:', { appId, redirectUri, state });

	if (!appId) {
		debug('Missing app_id');
		throw new ValidationError('app_id is required');
	}

	if (!redirectUri) {
		debug('Missing redirect_uri');
		throw new ValidationError('redirect_uri is required');
	}

	// Validate redirect URI format
	try {
		new URL(redirectUri);
		debug('Redirect URI is valid:', redirectUri);
	} catch {
		debug('Invalid redirect URI format:', redirectUri);
		throw new ValidationError('Invalid redirect_uri format');
	}

	// Check if app exists and is registered
	debug('Checking app:', appId);
	const app = await getAppById(appId);
	debug('App found:', app);

	if (!app || !app.isRegistered) {
		debug('App not found or not registered:', appId);
		throw new UnauthorizedError('Application not found or not registered');
	}

	// Store OAuth state in cookie for CSRF protection
	const authState = state || crypto.randomUUID();
	cookies.set('oauth_state', authState, {
		path: '/login',
		httpOnly: false,
		sameSite: 'lax',
		maxAge: 600 // 10 minutes
	});

	// Store app_id and redirect_uri in cookies for login page
	cookies.set('oauth_app_id', appId, {
		path: '/login',
		httpOnly: false,
		sameSite: 'lax',
		maxAge: 600 // 10 minutes
	});

	cookies.set('oauth_redirect_uri', app.callbackUrl, {
		path: '/login',
		httpOnly: false,
		sameSite: 'lax',
		maxAge: 600 // 10 minutes
	});

	debug('Cookies set, redirecting to login');

	// Redirect to login page with preserved query params
	const loginUrl = new URL('/login', url.origin);
	if (state) {
		loginUrl.searchParams.set('state', state);
	}

	debug('Redirecting to:', loginUrl.toString());
	throw redirect(302, loginUrl.toString());
};
