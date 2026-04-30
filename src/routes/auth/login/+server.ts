import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { loginSchema } from "$lib/server/utils/validators";
import {
  checkPassword,
  getUserRoles,
  getUserGroups,
} from "$lib/server/services/user.service";
import { createRefreshToken } from "$lib/server/services/token.service";
import { generateAccessToken } from "$lib/server/auth/jwt";
import {
  checkRateLimit,
  resetRateLimit,
} from "$lib/server/middleware/rate-limit.middleware";
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} from "$lib/server/utils/constants";
import { UnauthorizedError, ValidationError } from "$lib/server/utils/errors";
import { getAppById } from "$lib/server/services/app.service";
import { authCodeStore } from "$lib/server/auth/auth-code-store";

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    await checkRateLimit({ request } as any, "/auth/login");

    const body = await request.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      throw new ValidationError(result.error.errors[0].message);
    }

    const { username, password, appId } = result.data;

    const user = await checkPassword(username, password);
    if (!user) {
      throw new UnauthorizedError("Invalid credentials");
    }

    await resetRateLimit({ request } as any, "/auth/login");

    const roles = await getUserRoles(user.id);
    const groups = await getUserGroups(user.id);

    // Check if this is an OAuth flow (app_id from form or from cookies)
    const oauthAppId = appId || cookies.get("oauth_app_id");
    const redirectUri = cookies.get("oauth_redirect_uri");
    const oauthState = cookies.get("oauth_state");

    // Generate access token
    const accessKey = await generateAccessToken(
      user.id,
      user.username,
      roles,
      groups,
      oauthAppId,
    );

    // Create refresh token (stored in DB, returned via HttpOnly cookie)
    const refreshToken = await createRefreshToken(user.id, oauthAppId);

    // Set HttpOnly __Secure-refresh cookie
    cookies.set("refresh_token", refreshToken.token, {
      path: "/",
      domain: ".mettem.local",
      httpOnly: true,
      sameSite: "none",
      maxAge: REFRESH_TOKEN_TTL,
    });

    // If this is an OAuth flow (has redirect_uri in cookies)
    if (redirectUri && oauthAppId) {
      // Verify the app exists and is registered
      const app = await getAppById(oauthAppId);
      if (!app || !app.isRegistered) {
        throw new UnauthorizedError("Application not found or not registered");
      }

      // Verify redirect URI matches the app's callback URL
      try {
        const redirectUrl = new URL(redirectUri);
        const callbackUrl = new URL(app.callbackUrl);

        // Check if domains match (allow different ports for development)
        if (redirectUrl.hostname !== callbackUrl.hostname) {
          throw new UnauthorizedError("Invalid redirect URI");
        }
      } catch {
        throw new UnauthorizedError("Invalid redirect URI");
      }

      // Generate authorization code for OAuth flow
      const code = authCodeStore.generate({
        userId: user.id,
        appId: oauthAppId,
        clientId: oauthAppId,
        redirectUri,
      });

      // Clear OAuth cookies
      cookies.delete("oauth_app_id", { path: "/" });
      cookies.delete("oauth_redirect_uri", { path: "/" });
      cookies.delete("oauth_state", { path: "/" });

      // For OAuth flow, return redirect URL with code and state
      return json({
        success: true,
        redirect_url: `${redirectUri}?code=${code}&state=${oauthState}`,
      });
    }

    // Regular login flow — return only access_token (refresh is in cookie)
    return json({
      success: true,
      data: {
        user_id: user.id,
        access_key: accessKey,
        expires_in: ACCESS_TOKEN_TTL,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          roles,
          groups,
        },
      },
    });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};
