import { eq, and, lt, sql } from 'drizzle-orm';
import { db } from '../db';
import { refreshTokens, type RefreshToken } from '../db/schema';
import { hashPassword, verifyPassword } from '../auth/password';
import { REFRESH_TOKEN_TTL } from '../utils/constants';

export async function createRefreshToken(
	userId: string,
	appId?: string
): Promise<{
	token: string;
	tokenId: string;
}> {
	const tokenId = crypto.randomUUID();
	const token = crypto.randomUUID();
	const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL * 1000).toISOString();

	await db.insert(refreshTokens).values({
		id: tokenId,
		userId,
		token: await hashPassword(token),
		appId: appId ?? null,
		expiresAt
	});

	return { token, tokenId };
}

export async function validateRefreshToken(
	token: string,
	appId?: string
): Promise<{ userId: string; tokenId: string } | null> {
	const now = new Date().toISOString();

	// First try to find token with matching appId
	let tokenRecord: RefreshToken | undefined;

	if (appId) {
		tokenRecord = await db
			.select()
			.from(refreshTokens)
			.where(and(eq(refreshTokens.appId, appId), lt(refreshTokens.expiresAt, now)))
			.get();
	}

	// If not found with appId, try to find any token for the user
	if (!tokenRecord) {
		tokenRecord = await db
			.select()
			.from(refreshTokens)
			.where(lt(refreshTokens.expiresAt, now))
			.get();
	}

	if (!tokenRecord) {
		return null;
	}

	// Verify the token hash
	const isValid = await verifyPassword(token, tokenRecord.token);
	if (!isValid) {
		return null;
	}

	return {
		userId: tokenRecord.userId,
		tokenId: tokenRecord.id
	};
}

export async function revokeRefreshToken(userId: string, appId?: string): Promise<void> {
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
	const result = await db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, now)).run();
	return result.changes ?? 0;
}

export async function getUserTokens(userId: string): Promise<RefreshToken[]> {
	return db.select().from(refreshTokens).where(eq(refreshTokens.userId, userId)).all();
}

export async function getTokenById(tokenId: string): Promise<RefreshToken | null> {
	const result = await db.select().from(refreshTokens).where(eq(refreshTokens.id, tokenId)).get();
	return result ?? null;
}
