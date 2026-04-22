import { eq, and, desc, sql } from 'drizzle-orm';
import { db } from '../db';
import { users, userRoles, userGroups, roles, groups, type User } from '../db/schema';
import { hashPassword, verifyPassword } from '../auth/password';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors';
import { validatePassword } from '../utils/validators';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../utils/constants';

export interface CreateUserData {
	username: string;
	email: string;
	password: string;
	isActive?: boolean;
	roleIds?: string[];
	groupIds?: string[];
}

export interface UpdateUserData {
	email?: string;
	isActive?: boolean;
	password?: string;
	roleIds?: string[];
	groupIds?: string[];
}

export interface UserWithRoles {
	id: string;
	username: string;
	email: string;
	isActive: number;
	lastLogin: string | null;
	created_at: string;
	updated_at: string;
	roles: Array<{ id: string; name: string }>;
	groups: Array<{ id: string; name: string }>;
}

function toUserWithRoles(
	user: User,
	userRolesRows: { id: string; name: string }[],
	userGroupsRows: { id: string; name: string }[]
): UserWithRoles {
	return {
		id: user.id,
		username: user.username,
		email: user.email,
		isActive: user.isActive,
		lastLogin: user.lastLogin,
		created_at: user.created_at,
		updated_at: user.updated_at,
		roles: userRolesRows,
		groups: userGroupsRows
	};
}

export async function createUser(data: CreateUserData): Promise<UserWithRoles> {
	const existingUser = await db.select().from(users).where(eq(users.username, data.username)).get();
	if (existingUser) {
		throw new ConflictError('Username already exists');
	}

	const existingEmail = await db.select().from(users).where(eq(users.email, data.email)).get();
	if (existingEmail) {
		throw new ConflictError('Email already exists');
	}

	const passwordValidation = validatePassword(data.password);
	if (!passwordValidation.valid) {
		throw new ValidationError(passwordValidation.errors.join(', '));
	}

	const passwordHash = await hashPassword(data.password);
	const isActiveNum = data.isActive ? 1 : 1;

	const [user] = await db
		.insert(users)
		.values({
			username: data.username,
			email: data.email,
			passwordHash,
			isActive: isActiveNum
		})
		.returning();

	if (data.roleIds?.length) {
		for (const roleId of data.roleIds) {
			await db.insert(userRoles).values({ userId: user.id, roleId });
		}
	}

	if (data.groupIds?.length) {
		for (const groupId of data.groupIds) {
			await db.insert(userGroups).values({ userId: user.id, groupId });
		}
	}

	const result = await getUserWithRoles(user.id);
	if (!result) throw new Error('Failed to create user');
	return result;
}

export async function getUserById(id: string): Promise<UserWithRoles | null> {
	return getUserWithRoles(id);
}

export async function getUserByUsername(username: string): Promise<User | null> {
	return db.select().from(users).where(eq(users.username, username)).get() ?? null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
	return db.select().from(users).where(eq(users.email, email)).get() ?? null;
}

export async function updateUser(id: string, data: UpdateUserData): Promise<UserWithRoles> {
	const user = await db.select().from(users).where(eq(users.id, id)).get();
	if (!user) {
		throw new NotFoundError('User not found');
	}

	if (data.email !== undefined) {
		const existing = await db
			.select()
			.from(users)
			.where(and(eq(users.email, data.email), sql`${users.id} != ${id}`))
			.get();
		if (existing) {
			throw new ConflictError('Email already exists');
		}
		await db
			.update(users)
			.set({ email: data.email, updated_at: new Date().toISOString() })
			.where(eq(users.id, id));
	}

	if (data.isActive !== undefined) {
		await db
			.update(users)
			.set({ isActive: data.isActive ? 1 : 0, updated_at: new Date().toISOString() })
			.where(eq(users.id, id));
	}

	if (data.password !== undefined) {
		const passwordValidation = validatePassword(data.password);
		if (!passwordValidation.valid) {
			throw new ValidationError(passwordValidation.errors.join(', '));
		}
		const passwordHash = await hashPassword(data.password);
		await db
			.update(users)
			.set({ passwordHash, updated_at: new Date().toISOString() })
			.where(eq(users.id, id));
	}

	if (data.roleIds !== undefined) {
		await db.delete(userRoles).where(eq(userRoles.userId, id));
		for (const roleId of data.roleIds) {
			await db.insert(userRoles).values({ userId: id, roleId });
		}
	}

	if (data.groupIds !== undefined) {
		await db.delete(userGroups).where(eq(userGroups.userId, id));
		for (const groupId of data.groupIds) {
			await db.insert(userGroups).values({ userId: id, groupId });
		}
	}

	const result = await getUserById(id);
	if (!result) throw new Error('Failed to update user');
	return result;
}

export async function deleteUser(id: string): Promise<void> {
	const user = await db.select().from(users).where(eq(users.id, id)).get();
	if (!user) {
		throw new NotFoundError('User not found');
	}

	await db.delete(userRoles).where(eq(userRoles.userId, id));
	await db.delete(userGroups).where(eq(userGroups.userId, id));
	await db.delete(users).where(eq(users.id, id));
}

export async function getAllUsers(options?: {
	page?: number;
	limit?: number;
	search?: string;
	isActive?: boolean;
}): Promise<{ data: UserWithRoles[]; total: number; page: number; limit: number; pages: number }> {
	const page = options?.page ?? 1;
	const limit = Math.min(options?.limit ?? DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT);
	const offset = (page - 1) * limit;

	const whereConditions = [];
	if (options?.search) {
		whereConditions.push(
			sql`(${users.username} LIKE ${'%' + options.search + '%'} OR ${users.email} LIKE ${'%' + options.search + '%'})`
		);
	}
	if (options?.isActive !== undefined) {
		whereConditions.push(eq(users.isActive, options.isActive ? 1 : 0));
	}

	const where = whereConditions.length > 0 ? and(...whereConditions) : undefined;

	const [usersRows, countResult] = await Promise.all([
		db
			.select()
			.from(users)
			.where(where)
			.orderBy(desc(users.created_at))
			.limit(limit)
			.offset(offset),
		db
			.select({ count: sql`COUNT(*)`.as('count') })
			.from(users)
			.where(where)
	]);

	const total = Number(countResult[0]?.count) || 0;
	const pages = Math.ceil(total / limit);

	const data: UserWithRoles[] = [];
	for (const u of usersRows) {
		const userWithRoles = await getUserWithRoles(u.id);
		if (userWithRoles) data.push(userWithRoles);
	}

	return { data, total, page, limit, pages };
}

export async function checkPassword(username: string, password: string): Promise<User | null> {
	const user = await getUserByUsername(username);
	if (!user || !user.isActive) return null;

	const valid = await verifyPassword(password, user.passwordHash);
	if (!valid) return null;

	await db.update(users).set({ lastLogin: new Date().toISOString() }).where(eq(users.id, user.id));

	return user;
}

async function getUserWithRoles(userId: string): Promise<UserWithRoles | null> {
	const user = await db.select().from(users).where(eq(users.id, userId)).get();
	if (!user) return null;

	const userRolesRows = await db
		.select({ id: roles.id, name: roles.name })
		.from(userRoles)
		.innerJoin(roles, eq(userRoles.roleId, roles.id))
		.where(eq(userRoles.userId, userId));

	const userGroupsRows = await db
		.select({ id: groups.id, name: groups.name })
		.from(userGroups)
		.innerJoin(groups, eq(userGroups.groupId, groups.id))
		.where(eq(userGroups.userId, userId));

	return toUserWithRoles(user, userRolesRows, userGroupsRows);
}

export async function getUserRoles(userId: string): Promise<string[]> {
	const rows = await db
		.select({ name: roles.name })
		.from(userRoles)
		.innerJoin(roles, eq(userRoles.roleId, roles.id))
		.where(eq(userRoles.userId, userId));
	return rows.map((r) => r.name);
}

export async function getUserGroups(userId: string): Promise<string[]> {
	const rows = await db
		.select({ name: groups.name })
		.from(userGroups)
		.innerJoin(groups, eq(userGroups.groupId, groups.id))
		.where(eq(userGroups.userId, userId));
	return rows.map((r) => r.name);
}

export async function getUserList(): Promise<
	Array<{ id: string; username: string; roles: string[]; groups: string[]; isActive: number }>
> {
	const usersRows = await db.select().from(users).where(eq(users.isActive, 1));

	const result = [];
	for (const user of usersRows) {
		const roles = await getUserRoles(user.id);
		const groups = await getUserGroups(user.id);
		result.push({
			id: user.id,
			username: user.username,
			roles,
			groups,
			isActive: user.isActive
		});
	}
	return result;
}
