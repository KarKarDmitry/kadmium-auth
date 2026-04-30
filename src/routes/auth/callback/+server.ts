import { json, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { verifyAccessToken } from "$lib/server/auth/jwt";
import { getAppById } from "$lib/server/services/app.service";
import { UnauthorizedError, ValidationError } from "$lib/server/utils/errors";

export const GET: RequestHandler = async ({ url }) => {
  try {
    // Extract parameters from URL
    const accessToken = url.searchParams.get("access_token");
    const refreshToken = url.searchParams.get("refresh_token");
    const expiresIn = url.searchParams.get("expires_in");
    const tokenType = url.searchParams.get("token_type");
    const userId = url.searchParams.get("user_id");
    const username = url.searchParams.get("username");
    const state = url.searchParams.get("state");
    const appId = url.searchParams.get("app_id");

    // Validate required parameters
    if (!accessToken) {
      throw new ValidationError("access_token is required");
    }

    if (!refreshToken) {
      throw new ValidationError("refresh_token is required");
    }

    // Verify the access token
    const payload = await verifyAccessToken(accessToken);
    if (!payload) {
      throw new UnauthorizedError("Invalid access token");
    }

    // If appId is provided in token, verify the application
    if (payload.appId) {
      const app = await getAppById(payload.appId);
      if (!app || !app.isRegistered) {
        throw new UnauthorizedError("Application not found or not registered");
      }
    }

    // Return success response with token information
    return json({
      success: true,
      message: "OAuth callback received successfully",
      data: {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: expiresIn ? parseInt(expiresIn) : 900,
        token_type: tokenType || "Bearer",
        user_id: userId || payload.userId,
        username: username || payload.username,
        app_id: payload.appId || appId || null,
        state: state || null,
        token_payload: {
          userId: payload.userId,
          username: payload.username,
          roles: payload.roles,
          groups: payload.groups,
          appId: payload.appId,
          type: payload.type,
        },
      },
    });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body = await request.json();

    // Extract parameters from request body
    const accessToken = body.access_token;
    const refreshToken = body.refresh_token;
    const expiresIn = body.expires_in;
    const tokenType = body.token_type;
    const userId = body.user_id;
    const username = body.username;
    const state = body.state;
    const appId = body.app_id;

    // Validate required parameters
    if (!accessToken) {
      throw new ValidationError("access_token is required");
    }

    if (!refreshToken) {
      throw new ValidationError("refresh_token is required");
    }

    // Verify the access token
    const payload = await verifyAccessToken(accessToken);
    if (!payload) {
      throw new UnauthorizedError("Invalid access token");
    }

    // If appId is provided in token, verify the application
    if (payload.appId) {
      const app = await getAppById(payload.appId);
      if (!app || !app.isRegistered) {
        throw new UnauthorizedError("Application not found or not registered");
      }
    }

    // Return success response
    return json({
      success: true,
      message: "OAuth callback received successfully",
      data: {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: expiresIn || 900,
        token_type: tokenType || "Bearer",
        user_id: userId || payload.userId,
        username: username || payload.username,
        app_id: payload.appId || appId || null,
        state: state || null,
        token_payload: {
          userId: payload.userId,
          username: payload.username,
          roles: payload.roles,
          groups: payload.groups,
          appId: payload.appId,
          type: payload.type,
        },
      },
    });
  } catch (e) {
    const err = e as Error & { statusCode?: number };
    const status = err.statusCode || 400;
    throw error(status, { message: err.message });
  }
};
