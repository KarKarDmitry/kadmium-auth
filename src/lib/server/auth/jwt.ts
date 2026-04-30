import { SignJWT, jwtVerify } from "jose";
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
  JWT_SECRET,
} from "../utils/constants";
import { getPrivateKey, getPublicKey, loadKeys } from "./keys";

export interface AccessTokenPayload {
  userId: string;
  username: string;
  roles: string[];
  groups: string[];
  appId?: string;
  type: "access";
  sub: string;
  jti: string;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
  appId?: string;
  type: "refresh";
}

/**
 * Generate an access token signed with RS256 (private key).
 * Claims: sub (userId), username, roles, groups, appId, jti, iat, exp
 */
export async function generateAccessToken(
  userId: string,
  username: string,
  roles: string[] = [],
  groups: string[] = [],
  appId?: string,
): Promise<string> {
  await loadKeys();
  const privateKey = getPrivateKey();
  const jti = crypto.randomUUID();

  const builder = new SignJWT({
    userId,
    username,
    roles,
    groups,
    appId,
    type: "access",
  })
    .setProtectedHeader({ alg: "RS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL}s`)
    .setJti(jti);

  if (appId) {
    builder.setAudience(appId);
  }

  const token = await builder.sign(privateKey);

  return token;
}

/**
 * Generate a refresh token signed with HS256 (symmetric JWT_SECRET).
 * Refresh tokens are stored in DB; this JWT is a lightweight reference.
 */
export async function generateRefreshToken(
  userId: string,
  tokenId: string,
  appId?: string,
): Promise<string> {
  const secret = new TextEncoder().encode(JWT_SECRET);

  const token = await new SignJWT({
    userId,
    tokenId,
    appId,
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${REFRESH_TOKEN_TTL}s`)
    .sign(secret);

  return token;
}

/**
 * Verify an access token using the public key (RS256).
 */
export async function verifyAccessToken(
  token: string,
): Promise<AccessTokenPayload | null> {
  try {
    await loadKeys();
    const publicKey = getPublicKey();

    const { payload } = await jwtVerify(token, publicKey, {
      algorithms: ["RS256"],
    });

    // Ensure it's an access token
    if ((payload as any).type !== "access") return null;

    return {
      userId: payload.sub!,
      username: (payload as any).username as string,
      roles: ((payload as any).roles as string[]) || [],
      groups: ((payload as any).groups as string[]) || [],
      appId: (payload as any).appId as string | undefined,
      type: "access",
      sub: payload.sub!,
      jti: payload.jti!,
      iat: payload.iat!,
      exp: payload.exp!,
    };
  } catch {
    return null;
  }
}

/**
 * Verify a refresh token using the symmetric secret (HS256).
 */
export async function verifyRefreshToken(
  token: string,
): Promise<RefreshTokenPayload | null> {
  try {
    const secret = new TextEncoder().encode(JWT_SECRET);

    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if ((payload as any).type !== "refresh") return null;

    return {
      userId: (payload as any).userId as string,
      tokenId: (payload as any).tokenId as string,
      appId: (payload as any).appId as string | undefined,
      type: "refresh",
    };
  } catch {
    return null;
  }
}

/**
 * Decode a JWT without verification (for inspection only).
 */
export function decodeToken(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(parts[1]), (c) => c.charCodeAt(0)),
      ),
    );
    return payload;
  } catch {
    return null;
  }
}

/**
 * Extract appId from a token without verification.
 */
export function getAppIdFromToken(token: string): string | null {
  const payload = decodeToken(token);
  if (!payload) return null;
  return (payload as any).appId || null;
}
