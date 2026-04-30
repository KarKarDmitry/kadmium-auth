import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { authCodeStore } from "$lib/server/auth/auth-code-store";
import { generateAccessToken } from "$lib/server/auth/jwt";
import {
	getUserById,
	getUserRoles,
	getUserGroups,
} from "$lib/server/services/user.service";
import {
	ACCESS_TOKEN_TTL,
	CLUSTER_KEY,
} from "$lib/server/utils/constants";
import { UnauthorizedError, ValidationError } from "$lib/server/utils/errors";

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const { grant_type, code, app_id, cluster_key } = body;

		if (!grant_type || !code || !app_id || !cluster_key) {
			throw new ValidationError("Missing required fields: grant_type, code, app_id, cluster_key");
		}

		// Verify cluster key
		if (cluster_key !== CLUSTER_KEY) {
			throw new UnauthorizedError("Invalid cluster key");
		}

		if (grant_type === "authorization_code") {
			// Consume the authorization code (one-time use)
			const codeData = authCodeStore.consume(code);
			if (!codeData) {
				throw new UnauthorizedError("Invalid or expired authorization code");
			}

			// Verify app_id matches
			if (codeData.appId !== app_id) {
				throw new UnauthorizedError("app_id mismatch");
			}

			// Get user details
			const user = await getUserById(codeData.userId);
			if (!user) {
				throw new UnauthorizedError("User not found");
			}

			const roles = await getUserRoles(user.id);
			const groups = await getUserGroups(user.id);

			// Generate access token
			const accessToken = await generateAccessToken(
				user.id,
				user.username,
				roles,
				groups,
				app_id,
			);

			return json({
				access_token: accessToken,
				token_type: "Bearer",
				expires_in: ACCESS_TOKEN_TTL,
			});
		}

		// Unsupported grant_type
		throw new ValidationError(`Unsupported grant_type: ${grant_type}. Only 'authorization_code' is supported.`);
	} catch (e) {
		const err = e as Error & { statusCode?: number };
		const status = err.statusCode || 400;
		throw error(status, { message: err.message });
	}
};
