import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { verifySchema } from "$lib/server/utils/validators";
import { verifyAccessToken, getAppIdFromToken } from "$lib/server/auth/jwt";
import { getUserRoles, getUserGroups } from "$lib/server/services/user.service";
import { getAppById } from "$lib/server/services/app.service";
import { UnauthorizedError } from "$lib/server/utils/errors";

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body = await request.json();
    const result = verifySchema.safeParse(body);

    if (!result.success) {
      throw new Error(result.error.errors[0].message);
    }

    const { access_key } = result.data;
    const payload = await verifyAccessToken(access_key);

    if (!payload) {
      throw new UnauthorizedError("Invalid or expired access_key");
    }

    // Check if token has appId and verify the application
    const appId = payload.appId;
    if (appId) {
      const app = await getAppById(appId);
      if (!app || !app.isRegistered) {
        throw new UnauthorizedError("Application not found or not registered");
      }
    }

    // Get fresh user data from database
    const roles = await getUserRoles(payload.userId);
    const groups = await getUserGroups(payload.userId);

    return json(
      {
        success: true,
        deprecated: true,
        warning:
          "This endpoint is deprecated. Use local JWT verification with JWKS instead.",
        data: {
          user_id: payload.userId,
          username: payload.username,
          roles,
          groups,
          app_id: appId || null,
        },
      },
      {
        headers: {
          Deprecated: "true",
        },
      },
    );
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};
