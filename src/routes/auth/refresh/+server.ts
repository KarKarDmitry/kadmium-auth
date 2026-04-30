import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { generateAccessToken } from "$lib/server/auth/jwt";
import {
  validateRefreshToken,
  revokeRefreshTokenById,
  revokeRefreshToken,
  createRefreshToken,
} from "$lib/server/services/token.service";
import {
  getUserById,
  getUserRoles,
  getUserGroups,
} from "$lib/server/services/user.service";
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} from "$lib/server/utils/constants";
import { UnauthorizedError } from "$lib/server/utils/errors";
import { db } from "$lib/server/db";
import { refreshTokens } from "$lib/server/db/schema";
import { gt } from "drizzle-orm";

const ALLOWED_ORIGINS = [
  "https://test.mettem.local",
  "https://tabel.mettem.local",
  "https://opp.mettem.local",
];

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    // ====== LOG: ALL COOKIES ======
    const allCookies: Record<string, string> = {};
    // Получаем заголовок Cookie (все сырые cookies)
    const rawCookieHeader = request.headers.get("cookie") || "";
    console.log("========================================");
    console.log("[REFRESH DEBUG] Raw Cookie header:", rawCookieHeader);
    console.log("[REFRESH DEBUG] All cookies via SvelteKit:");
    for (const [name, value] of Object.entries(cookies.getAll())) {
      console.log(`  ${name} = ${value}`);
      allCookies[name] = value;
    }

    // 1. Check Origin header (CSRF protection)
    const origin = request.headers.get("origin");
    console.log("[REFRESH DEBUG] Origin:", origin);
    const allowed = !origin || ALLOWED_ORIGINS.includes(origin);

    if (!allowed) {
      console.log("[REFRESH DEBUG] Origin not allowed!");
      throw new UnauthorizedError("Origin not allowed");
    }

    // 2. Read refresh token from HttpOnly cookie
    const refreshToken = cookies.get("refresh_token");
    console.log("[REFRESH DEBUG] refresh_token from cookie:", refreshToken);

    if (!refreshToken) {
      console.log("[REFRESH DEBUG] No refresh token cookie found!");
      throw new UnauthorizedError("No refresh token cookie");
    }

    // 3. Read body for optional app_id
    let appId: string | undefined;
    try {
      const body = await request.json();
      appId = body.app_id;
      console.log("[REFRESH DEBUG] app_id from body:", appId);
    } catch {
      console.log("[REFRESH DEBUG] No body or failed to parse");
    }

    // ====== LOG: ALL VALID TOKENS IN DB ======
    try {
      const now = new Date().toISOString();
      console.log("[REFRESH DEBUG] Current time (ISO):", now);

      const allValidTokens = await db
        .select({
          id: refreshTokens.id,
          userId: refreshTokens.userId,
          appId: refreshTokens.appId,
          expiresAt: refreshTokens.expiresAt,
          tokenPrefix: refreshTokens.token,
        })
        .from(refreshTokens)
        .where(gt(refreshTokens.expiresAt, now))
        .all();

      console.log(
        "[REFRESH DEBUG] Total valid (non-expired) tokens in DB:",
        allValidTokens.length,
      );
      for (const t of allValidTokens) {
        console.log(
          `  Token ID: ${t.id}, userId: ${t.userId}, appId: ${t.appId}, expiresAt: ${t.expiresAt}, tokenHash: ${t.tokenPrefix.substring(0, 20)}...`,
        );
      }
    } catch (dbErr) {
      console.error("[REFRESH DEBUG] Error querying DB tokens:", dbErr);
    }

    // 4. Validate the refresh token against database
    console.log(
      "[REFRESH DEBUG] Calling validateRefreshToken with appId:",
      appId,
    );
    const validationResult = await validateRefreshToken(refreshToken, appId);
    console.log(
      "[REFRESH DEBUG] validateRefreshToken result:",
      validationResult,
    );

    if (!validationResult) {
      console.log("[REFRESH DEBUG] Validation FAILED — clearing cookie");
      cookies.delete("refresh_token", { path: "/", domain: ".mettem.local" });
      throw new UnauthorizedError("Refresh token not found or invalid");
    }

    console.log(
      "[REFRESH DEBUG] Validation SUCCESS — userId:",
      validationResult.userId,
      "tokenId:",
      validationResult.tokenId,
    );

    // 5. Verify user still exists
    const user = await getUserById(validationResult.userId);
    console.log(
      "[REFRESH DEBUG] getUserById result:",
      user ? `found (${user.id})` : "NOT FOUND",
    );

    if (!user) {
      console.log(
        "[REFRESH DEBUG] User not found — revoking token and clearing cookie",
      );
      await revokeRefreshTokenById(validationResult.tokenId);
      cookies.delete("refresh_token", { path: "/", domain: ".mettem.local" });
      throw new UnauthorizedError("User not found");
    }

    // 6. Get user roles and groups
    const roles = await getUserRoles(user.id);
    const groups = await getUserGroups(user.id);
    console.log("[REFRESH DEBUG] Roles:", roles, "Groups:", groups);

    // 7. Generate new access token
    const accessKey = await generateAccessToken(
      user.id,
      user.username,
      roles,
      groups,
      appId,
    );
    console.log("[REFRESH DEBUG] New access token generated");

    // 8. Rotate refresh token:
    console.log(
      "[REFRESH DEBUG] Revoking old token ID:",
      validationResult.tokenId,
    );
    await revokeRefreshTokenById(validationResult.tokenId);

    // Invalidate all remaining old tokens for this user
    console.log(
      "[REFRESH DEBUG] Cleaning up all old tokens for user:",
      user.id,
      "appId:",
      appId,
    );
    await revokeRefreshToken(user.id, appId);

    const newRefreshToken = await createRefreshToken(user.id, appId);
    console.log(
      "[REFRESH DEBUG] New refresh token created:",
      newRefreshToken.token.substring(0, 8) + "...",
    );

    cookies.set("refresh_token", newRefreshToken.token, {
      path: "/",
      domain: ".mettem.local",
      httpOnly: true,
      sameSite: "none",
      maxAge: REFRESH_TOKEN_TTL,
    });
    console.log(
      "[REFRESH DEBUG] New refresh cookie set, maxAge:",
      REFRESH_TOKEN_TTL,
    );

    return json({
      success: true,
      data: {
        access_key: accessKey,
        expires_in: ACCESS_TOKEN_TTL,
      },
    });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    console.error("[REFRESH DEBUG] Final error:", err.message);
    throw error(status, { message: err.message });
  }
};
