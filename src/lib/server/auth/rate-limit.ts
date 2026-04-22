import { RATE_LIMIT_ATTEMPTS, RATE_LIMIT_WINDOW } from '../utils/constants';

export interface RateLimitResult {
	allowed: boolean;
	remainingAttempts: number;
	resetAt: Date;
}

export function getResetAt(): Date {
	return new Date(Date.now() + RATE_LIMIT_WINDOW);
}

export function isRateLimitExceeded(attempts: number): boolean {
	return attempts >= RATE_LIMIT_ATTEMPTS;
}

export function getRemainingAttempts(attempts: number): number {
	return Math.max(0, RATE_LIMIT_ATTEMPTS - attempts);
}

export function shouldResetRateLimit(resetAt: Date): boolean {
	return Date.now() >= resetAt.getTime();
}
