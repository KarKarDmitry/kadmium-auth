import { z } from 'zod';

export const emailSchema = z.string().email('Invalid email format');

export const usernameSchema = z
	.string()
	.min(3, 'Username must be at least 3 characters')
	.max(30, 'Username must be at most 30 characters')
	.regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers and underscores');

export const passwordSchema = z
	.string()
	.min(6, 'Password must be at least 6 characters')
	.max(100, 'Password must be at most 100 characters');

export const appIdSchema = z
	.string()
	.min(1, 'App ID is required')
	.max(50, 'App ID must be at most 50 characters')
	.regex(/^[a-zA-Z0-9_-]+$/, 'App ID can only contain letters, numbers, dashes and underscores');

export const roleNameSchema = z
	.string()
	.min(1, 'Role name is required')
	.max(30, 'Role name must be at most 30 characters')
	.regex(/^[a-zA-Z0-9_]+$/, 'Role name can only contain letters, numbers and underscores');

export const groupNameSchema = z
	.string()
	.min(1, 'Group name is required')
	.max(30, 'Group name must be at most 30 characters')
	.regex(/^[a-zA-Z0-9_]+$/, 'Group name can only contain letters, numbers and underscores');

export const loginSchema = z.object({
	username: usernameSchema,
	password: passwordSchema,
	appId: appIdSchema.optional()
});

export const registerAppSchema = z.object({
	app_id: appIdSchema,
	callback_url: z.string().url('Invalid callback URL'),
	cluster_key: z.string().min(1, 'Cluster key is required')
});

export const unregisterAppSchema = z.object({
	app_id: appIdSchema,
	cluster_key: z.string().min(1, 'Cluster key is required')
});

export const refreshSchema = z.object({
	refresh_key: z.string().min(1, 'Refresh key is required')
});

export const verifySchema = z.object({
	access_key: z.string().min(1, 'Access key is required')
});

export const createUserSchema = z.object({
	username: usernameSchema,
	email: emailSchema,
	password: passwordSchema,
	isActive: z.boolean().optional(),
	roleIds: z.array(z.string().uuid()).optional(),
	groupIds: z.array(z.string().uuid()).optional()
});

export const updateUserSchema = z.object({
	email: emailSchema.optional(),
	isActive: z.boolean().optional(),
	password: passwordSchema.optional(),
	roleIds: z.array(z.string().uuid()).optional(),
	groupIds: z.array(z.string().uuid()).optional()
});

export const createRoleSchema = z.object({
	name: roleNameSchema,
	description: z.string().max(500).optional()
});

export const updateRoleSchema = z.object({
	name: roleNameSchema.optional(),
	description: z.string().max(500).optional()
});

export const createGroupSchema = z.object({
	name: groupNameSchema,
	description: z.string().max(500).optional()
});

export const updateGroupSchema = z.object({
	name: groupNameSchema.optional(),
	description: z.string().max(500).optional()
});

export function validateEmail(email: string): boolean {
	return emailSchema.safeParse(email).success;
}

export function validateUsername(username: string): boolean {
	return usernameSchema.safeParse(username).success;
}

export function validatePassword(password: string): { valid: boolean; errors: string[] } {
	const result = passwordSchema.safeParse(password);
	return {
		valid: result.success,
		errors: result.error ? result.error.errors.map((e) => e.message) : []
	};
}

export function validateAppId(appId: string): boolean {
	return appIdSchema.safeParse(appId).success;
}
