export const JWT_SECRET = process.env.JWT_SECRET ?? 'default-jwt-secret';
export const CLUSTER_KEY = process.env.CLUSTER_KEY ?? 'default-cluster-key';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin123';

export const ACCESS_TOKEN_TTL = 900;
export const REFRESH_TOKEN_TTL = 604800;

export const RATE_LIMIT_ATTEMPTS = 5;
export const RATE_LIMIT_WINDOW = 15 * 60 * 1000;

export const BCRYPT_ROUNDS = 10;

export const DEFAULT_PAGE_LIMIT = 50;
export const MAX_PAGE_LIMIT = 100;
