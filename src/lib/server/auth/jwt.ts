import jwt from 'jsonwebtoken';
import { JWT_SECRET, ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL } from '../utils/constants';

export interface AccessTokenPayload {
	userId: string;
	username: string;
	roles: string[];
	groups: string[];
	appId?: string; // Added: which application this token is for
	type: 'access';
}

export interface RefreshTokenPayload {
	userId: string;
	tokenId: string; // Added: reference to DB record for refresh token
	appId?: string; // Added: which application this token is for
	type: 'refresh';
}

export function generateAccessToken(
	userId: string,
	username: string,
	roles: string[] = [],
	groups: string[] = [],
	appId?: string
): string {
	const payload: AccessTokenPayload = {
		userId,
		username,
		roles,
		groups,
		appId,
		type: 'access'
	};
	return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
}

export function generateRefreshToken(userId: string, tokenId: string, appId?: string): string {
	const payload: RefreshTokenPayload = {
		userId,
		tokenId,
		appId,
		type: 'refresh'
	};
	return jwt.sign(payload, JWT_SECRET, { expiresIn: REFRESH_TOKEN_TTL });
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
	try {
		const payload = jwt.verify(token, JWT_SECRET) as AccessTokenPayload;
		if (payload.type !== 'access') return null;
		return payload;
	} catch {
		return null;
	}
}

export function verifyRefreshToken(token: string): RefreshTokenPayload | null {
	try {
		const payload = jwt.verify(token, JWT_SECRET) as RefreshTokenPayload;
		if (payload.type !== 'refresh') return null;
		return payload;
	} catch {
		return null;
	}
}

export function decodeToken(token: string): AccessTokenPayload | RefreshTokenPayload | null {
	try {
		return jwt.decode(token) as AccessTokenPayload | RefreshTokenPayload | null;
	} catch {
		return null;
	}
}

// Helper function to extract appId from token for validation
export function getAppIdFromToken(token: string): string | null {
	const payload = decodeToken(token);
	if (!payload) return null;

	if (payload.type === 'access') {
		return (payload as AccessTokenPayload).appId || null;
	} else if (payload.type === 'refresh') {
		return (payload as RefreshTokenPayload).appId || null;
	}

	return null;
}
