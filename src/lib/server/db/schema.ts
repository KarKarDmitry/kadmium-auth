import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

function timestamps() {
	return {
		created_at: text('created_at')
			.default(sql`CURRENT_TIMESTAMP`)
			.notNull(),
		updated_at: text('updated_at')
			.default(sql`CURRENT_TIMESTAMP`)
			.notNull()
	};
}

export const roles = sqliteTable('roles', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull().unique(),
	description: text('description'),
	...timestamps()
});

export const groups = sqliteTable('groups', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull().unique(),
	description: text('description'),
	...timestamps()
});

export const userRoles = sqliteTable('user_roles', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	userId: text('user_id').notNull(),
	roleId: text('role_id').notNull(),
	assignedAt: text('assigned_at')
		.default(sql`CURRENT_TIMESTAMP`)
		.notNull()
});

export const userGroups = sqliteTable('user_groups', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	userId: text('user_id').notNull(),
	groupId: text('group_id').notNull(),
	assignedAt: text('assigned_at')
		.default(sql`CURRENT_TIMESTAMP`)
		.notNull()
});

export const users = sqliteTable('users', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	username: text('username').notNull().unique(),
	email: text('email').notNull().unique(),
	passwordHash: text('password_hash').notNull(),
	isActive: integer('is_active').default(1).notNull(),
	lastLogin: text('last_login'),
	...timestamps()
});

export const applications = sqliteTable('applications', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	appId: text('app_id').notNull().unique(),
	callbackUrl: text('callback_url').notNull(),
	clusterName: text('cluster_name').notNull(),
	accessKey: text('access_key').notNull(),
	refreshKey: text('refresh_key').notNull(),
	isRegistered: integer('is_registered').default(1).notNull(),
	lastHeartbeat: text('last_heartbeat'),
	...timestamps()
});

export const refreshTokens = sqliteTable('refresh_tokens', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	userId: text('user_id').notNull(),
	token: text('token').notNull(),
	appId: text('app_id'),
	expiresAt: text('expires_at').notNull(),
	createdAt: text('created_at')
		.default(sql`CURRENT_TIMESTAMP`)
		.notNull()
});

export const rateLimits = sqliteTable('rate_limits', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	ipAddress: text('ip_address').notNull(),
	endpoint: text('endpoint').default('/auth/login').notNull(),
	attempts: integer('attempts').default(0).notNull(),
	resetAt: text('reset_at').notNull(),
	createdAt: text('created_at')
		.default(sql`CURRENT_TIMESTAMP`)
		.notNull()
});

export type Role = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;
export type Group = typeof groups.$inferSelect;
export type NewGroup = typeof groups.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Application = typeof applications.$inferSelect;
export type NewApplication = typeof applications.$inferInsert;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type NewRefreshToken = typeof refreshTokens.$inferInsert;
export type RateLimit = typeof rateLimits.$inferSelect;
export type NewRateLimit = typeof rateLimits.$inferInsert;
