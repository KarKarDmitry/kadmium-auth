import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPublicKeyPem, loadKeys } from '$lib/server/auth/keys';
import { exportJWK } from 'jose';

let cachedJwks: string | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 3600 * 1000; // 1 hour

export const GET: RequestHandler = async ({ request }) => {
	try {
		await loadKeys();

		// Check cache
		const now = Date.now();
		if (cachedJwks && now - cacheTimestamp < CACHE_TTL) {
			return new Response(cachedJwks, {
				headers: {
					'Content-Type': 'application/json',
					'Cache-Control': `public, max-age=${CACHE_TTL / 1000}`,
					'Access-Control-Allow-Origin': '*'
				}
			});
		}

		// Import the public key PEM into a CryptoKey to then export as JWK
		// Since we already have the KeyLike from loadKeys, we need to re-import
		const { importSPKI } = await import('jose');
		const publicKey = await importSPKI(getPublicKeyPem(), 'RS256');
		const jwk = await exportJWK(publicKey);

		// Add required JWKS fields
		jwk.kid = 'rsa-1';
		jwk.use = 'sig';
		jwk.alg = 'RS256';

		const jwks = {
			keys: [jwk]
		};

		const body = JSON.stringify(jwks);
		cachedJwks = body;
		cacheTimestamp = now;

		return new Response(body, {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': `public, max-age=${CACHE_TTL / 1000}`,
				'Access-Control-Allow-Origin': '*'
			}
		});
	} catch (e) {
		const err = e as Error;
		return new Response(JSON.stringify({ error: err.message }), {
			status: 500,
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'no-cache'
			}
		});
	}
};
