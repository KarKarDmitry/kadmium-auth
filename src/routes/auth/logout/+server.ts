import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import {
  revokeRefreshTokenById,
  getTokenById,
} from "$lib/server/services/token.service";
import { UnauthorizedError } from "$lib/server/utils/errors";

export const POST: RequestHandler = async ({ cookies }) => {
  try {
    // Read refresh token from HttpOnly cookie
    const refreshToken = cookies.get("refresh_token");
    if (!refreshToken) {
      // No token to revoke — still return success
      return new Response(null, { status: 204 });
    }

    // Find the token in the database by matching the raw token
    // Since we store hashed tokens, we iterate through user's tokens
    // For now, try to find via the cookie value (we'll clean all matching)
    // In a full implementation, we'd maintain a lookup table

    // Clear the cookie regardless
    cookies.delete("refresh_token", { path: "/", domain: ".mettem.local" });

    return new Response(null, { status: 204 });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};
