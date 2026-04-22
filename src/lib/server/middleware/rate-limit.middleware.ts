import type { RequestEvent } from '@sveltejs/kit';
import { eq, and } from 'drizzle-orm';
import { db } from '../db';
import { rateLimits } from '../db/schema';
import { RATE_LIMIT_ATTEMPTS, RATE_LIMIT_WINDOW } from '../utils/constants';
import { RateLimitError } from '../utils/errors';

export function getClientIp(event: RequestEvent): string {
	const forwarded = event.request.headers.get('x-forwarded-for');
	if (forwarded) {
		return forwarded.split(',')[0].trim();
	}
	return event.request.headers.get('x-real-ip') ?? 'unknown';
}

export async function checkRateLimit(
	event: RequestEvent,
	endpoint: string = '/auth/login'
): Promise<void> {
	const ip = getClientIp(event);
	const now = new Date();
	const resetAt = new Date(now.getTime() + RATE_LIMIT_WINDOW);

	const existing = await db
		.select()
		.from(rateLimits)
		.where(and(eq(rateLimits.ipAddress, ip), eq(rateLimits.endpoint, endpoint)))
		.get();

	if (!existing) {
		await db.insert(rateLimits).values({
			ipAddress: ip,
			endpoint,
			attempts: 1,
			resetAt: resetAt.toISOString()
		});
		return;
	}

	const existingResetAt = new Date(existing.resetAt);
	if (now >= existingResetAt) {
		await db
			.update(rateLimits)
			.set({ attempts: 1, resetAt: resetAt.toISOString() })
			.where(and(eq(rateLimits.ipAddress, ip), eq(rateLimits.endpoint, endpoint)));
		return;
	}

	if (existing.attempts >= RATE_LIMIT_ATTEMPTS) {
		throw new RateLimitError('Too many login attempts. Try again later.');
	}

	await db
		.update(rateLimits)
		.set({ attempts: existing.attempts + 1 })
		.where(and(eq(rateLimits.ipAddress, ip), eq(rateLimits.endpoint, endpoint)));
}

export async function resetRateLimit(
	event: RequestEvent,
	endpoint: string = '/auth/login'
): Promise<void> {
	const ip = getClientIp(event);
	await db
		.delete(rateLimits)
		.where(and(eq(rateLimits.ipAddress, ip), eq(rateLimits.endpoint, endpoint)));
}

export async function getRateLimitStatus(event: RequestEvent, endpoint: string = '/auth/login') {
	const ip = getClientIp(event);
	const record = await db
		.select()
		.from(rateLimits)
		.where(and(eq(rateLimits.ipAddress, ip), eq(rateLimits.endpoint, endpoint)))
		.get();

	if (!record) {
		return { attempts: 0, remaining: RATE_LIMIT_ATTEMPTS, resetAt: null };
	}

	const now = Date.now();
	const resetAt = new Date(record.resetAt).getTime();

	if (now >= resetAt) {
		return { attempts: 0, remaining: RATE_LIMIT_ATTEMPTS, resetAt: null };
	}

	return {
		attempts: record.attempts,
		remaining: Math.max(0, RATE_LIMIT_ATTEMPTS - record.attempts),
		resetAt: new Date(record.resetAt)
	};
}
