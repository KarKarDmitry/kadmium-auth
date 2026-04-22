import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { refreshSchema } from '$lib/server/utils/validators';
import {
	verifyRefreshToken,
	generateAccessToken,
	generateRefreshToken
} from '$lib/server/auth/jwt';
import {
	validateRefreshToken,
	revokeRefreshTokenById,
	createRefreshToken
} from '$lib/server/services/token.service';
import { getUserById, getUserRoles, getUserGroups } from '$lib/server/services/user.service';
import { ACCESS_TOKEN_TTL } from '$lib/server/utils/constants';
import { UnauthorizedError } from '$lib/server/utils/errors';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const result = refreshSchema.safeParse(body);

		if (!result.success) {
			throw new Error(result.error.errors[0].message);
		}

		const { refresh_key } = result.data;

		// First verify the JWT structure
		const payload = verifyRefreshToken(refresh_key);
		if (!payload) {
			throw new UnauthorizedError('Invalid or expired refresh_key');
		}

		// Extract appId from token if present
		const appId = payload.appId;

		// Validate the refresh token against database
		const validationResult = await validateRefreshToken(refresh_key, appId);
		if (!validationResult) {
			throw new UnauthorizedError('Refresh token not found or invalid');
		}

		// Verify tokenId matches
		if (validationResult.tokenId !== payload.tokenId) {
			throw new UnauthorizedError('Token ID mismatch');
		}

		// Verify user exists
		const user = await getUserById(validationResult.userId);
		if (!user) {
			throw new UnauthorizedError('User not found');
		}

		// Get user roles and groups
		const roles = await getUserRoles(user.id);
		const groups = await getUserGroups(user.id);

		// Generate new access token
		const accessKey = generateAccessToken(user.id, user.username, roles, groups, appId);

		// Revoke old refresh token (optional: implement refresh token rotation)
		// await revokeRefreshTokenById(validationResult.tokenId);

		// Create new refresh token (optional: implement refresh token rotation)
		// const newRefreshToken = await createRefreshToken(user.id, appId);
		// const newRefreshKey = generateRefreshToken(user.id, newRefreshToken.tokenId, appId);

		return json({
			success: true,
			data: {
				access_key: accessKey,
				expires_in: ACCESS_TOKEN_TTL
				// Uncomment if implementing refresh token rotation:
				// refresh_key: newRefreshKey
			}
		});
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};
