import type { Handle } from "@sveltejs/kit";
import { verifyAccessToken } from "$lib/server/auth/jwt";
import bootstap from "$lib/server/bootstrap";

await bootstap();

export const handle: Handle = async ({ event, resolve }) => {
  // Try to get token from cookie first, then header
  let token = event.cookies.get("auth_access_token");

  if (!token) {
    const authHeader = event.request.headers.get("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7);
    }
  }

  if (token) {
    const payload = await verifyAccessToken(token);
    if (payload) {
      event.locals.user = {
        id: payload.userId,
        username: payload.username,
        roles: payload.roles,
        groups: payload.groups,
      };
    }
  }

  return resolve(event);
};
