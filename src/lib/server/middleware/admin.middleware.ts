import type { RequestEvent } from "@sveltejs/kit";
import { requireAuth, type AuthUser } from "./auth.middleware";
import { ForbiddenError } from "../utils/errors";

export async function requireAdmin(event: RequestEvent): Promise<AuthUser> {
  const user = await requireAuth(event);
  if (!user.roles.includes("admin")) {
    throw new ForbiddenError("Admin access required");
  }
  return user;
}

export function hasAdminRole(user: AuthUser): boolean {
  return user.roles.includes("admin");
}
