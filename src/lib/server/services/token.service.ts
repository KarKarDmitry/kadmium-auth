import { eq, and, gt, lt, sql } from "drizzle-orm";
import { db } from "../db";
import { refreshTokens, type RefreshToken } from "../db/schema";
import { hashPassword, verifyPassword } from "../auth/password";
import { REFRESH_TOKEN_TTL } from "../utils/constants";

export async function createRefreshToken(
  userId: string,
  appId?: string,
): Promise<{
  token: string;
  tokenId: string;
}> {
  const tokenId = crypto.randomUUID();
  const token = crypto.randomUUID();
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_TTL * 1000,
  ).toISOString();

  await db.insert(refreshTokens).values({
    id: tokenId,
    userId,
    token: await hashPassword(token),
    appId: appId ?? null,
    expiresAt,
  });

  return { token, tokenId };
}

export async function validateRefreshToken(
  token: string,
  appId?: string,
): Promise<{ userId: string; tokenId: string } | null> {
  const now = new Date().toISOString();

  // Get ALL non-expired tokens (filtered by appId if provided)
  const whereClause = appId
    ? and(eq(refreshTokens.appId, appId), gt(refreshTokens.expiresAt, now))
    : gt(refreshTokens.expiresAt, now);

  const allTokens = await db
    .select()
    .from(refreshTokens)
    .where(whereClause)
    .all();

  if (allTokens.length === 0) {
    return null;
  }

  // Try to find the token whose hash matches the given raw token
  for (const tokenRecord of allTokens) {
    const isValid = await verifyPassword(token, tokenRecord.token);
    if (isValid) {
      return {
        userId: tokenRecord.userId,
        tokenId: tokenRecord.id,
      };
    }
  }

  // No matching token found
  return null;
}

export async function revokeRefreshToken(
  userId: string,
  appId?: string,
): Promise<void> {
  const where = appId
    ? and(eq(refreshTokens.userId, userId), eq(refreshTokens.appId, appId))
    : eq(refreshTokens.userId, userId);

  await db.delete(refreshTokens).where(where);
}

export async function revokeRefreshTokenById(tokenId: string): Promise<void> {
  await db.delete(refreshTokens).where(eq(refreshTokens.id, tokenId));
}

export async function cleanupExpiredTokens(): Promise<number> {
  const now = new Date().toISOString();
  const result = await db
    .delete(refreshTokens)
    .where(lt(refreshTokens.expiresAt, now))
    .run();
  return result.changes ?? 0;
}

export async function getUserTokens(userId: string): Promise<RefreshToken[]> {
  return db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.userId, userId))
    .all();
}

export async function getTokenById(
  tokenId: string,
): Promise<RefreshToken | null> {
  const result = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.id, tokenId))
    .get();
  return result ?? null;
}
