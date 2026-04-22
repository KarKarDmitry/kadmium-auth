export class AppError extends Error {
	constructor(
		public statusCode: number,
		public message: string,
		public code?: string
	) {
		super(message);
		this.name = 'AppError';
	}
}

export class UnauthorizedError extends AppError {
	constructor(message = 'Unauthorized') {
		super(401, message, 'UNAUTHORIZED');
		this.name = 'UnauthorizedError';
	}
}

export class ForbiddenError extends AppError {
	constructor(message = 'Forbidden') {
		super(403, message, 'FORBIDDEN');
		this.name = 'ForbiddenError';
	}
}

export class NotFoundError extends AppError {
	constructor(message = 'Not found') {
		super(404, message, 'NOT_FOUND');
		this.name = 'NotFoundError';
	}
}

export class ValidationError extends AppError {
	constructor(message = 'Validation failed') {
		super(400, message, 'VALIDATION_ERROR');
		this.name = 'ValidationError';
	}
}

export class ConflictError extends AppError {
	constructor(message = 'Conflict') {
		super(409, message, 'CONFLICT');
		this.name = 'ConflictError';
	}
}

export class RateLimitError extends AppError {
	constructor(message = 'Too many requests') {
		super(429, message, 'RATE_LIMIT');
		this.name = 'RateLimitError';
	}
}

export function handleError(error: unknown) {
	if (error instanceof AppError) {
		return { error: error.message, code: error.code };
	}
	return { error: 'Internal server error' };
}
