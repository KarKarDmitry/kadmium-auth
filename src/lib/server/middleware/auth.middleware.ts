import type { RequestEvent } from "@sveltejs/kit";
import { verifyAccessToken, type AccessTokenPayload } from "../auth/jwt";
import { UnauthorizedError } from "../utils/errors";

export interface AuthUser {
  id: string;
  username: string;
  roles: string[];
  groups: string[];
}

export async function getAuthFromRequest(
  event: RequestEvent,
): Promise<AuthUser | null> {
  // First check if user is already set in locals (from hooks)
  if (event.locals.user) {
    return event.locals.user as AuthUser;
  }

  // Fallback to Authorization header
  const authHeader = event.request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7);
  const payload = await verifyAccessToken(token);
  if (!payload) {
    return null;
  }

  return {
    id: payload.userId,
    username: payload.username,
    roles: payload.roles,
    groups: payload.groups,
  };
}

export async function requireAuth(event: RequestEvent): Promise<AuthUser> {
  const user = await getAuthFromRequest(event);
  if (!user) {
    throw new UnauthorizedError("Authentication required");
  }
  return user;
}

export function getUserFromEvent(event: RequestEvent): AuthUser | null {
  return event.locals.user as AuthUser | null;
}

export function setUserOnLocals(event: RequestEvent, user: AuthUser): void {
  event.locals.user = user;
}
