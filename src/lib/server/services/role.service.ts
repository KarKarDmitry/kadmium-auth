import { eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { roles, userRoles, type Role } from '../db/schema';
import { ConflictError, NotFoundError } from '../utils/errors';

export interface CreateRoleData {
	name: string;
	description?: string;
}

export interface UpdateRoleData {
	name?: string;
	description?: string;
}

export interface RoleWithCount extends Role {
	userCount: number;
}

export async function createRole(data: CreateRoleData): Promise<Role> {
	const existing = await db.select().from(roles).where(eq(roles.name, data.name)).get();
	if (existing) {
		throw new ConflictError('Role already exists');
	}

	const [role] = await db.insert(roles).values(data).returning();
	return role;
}

export async function getRoleById(id: string): Promise<Role | null> {
	const result = await db.select().from(roles).where(eq(roles.id, id)).get();
	return result ?? null;
}

export async function getRoleByName(name: string): Promise<Role | null> {
	const result = await db.select().from(roles).where(eq(roles.name, name)).get();
	return result ?? null;
}

export async function updateRole(id: string, data: UpdateRoleData): Promise<Role> {
	const role = await getRoleById(id);
	if (!role) {
		throw new NotFoundError('Role not found');
	}

	if (data.name && data.name !== role.name) {
		const existing = await getRoleByName(data.name);
		if (existing) {
			throw new ConflictError('Role name already exists');
		}
	}

	const [updated] = await db.update(roles).set(data).where(eq(roles.id, id)).returning();
	return updated;
}

export async function deleteRole(id: string): Promise<void> {
	const role = await getRoleById(id);
	if (!role) {
		throw new NotFoundError('Role not found');
	}

	const assigned = await db.select().from(userRoles).where(eq(userRoles.roleId, id)).get();
	if (assigned) {
		throw new ConflictError('Role is assigned to users');
	}

	await db.delete(roles).where(eq(roles.id, id));
}

export async function getAllRoles(): Promise<RoleWithCount[]> {
	const rolesRows = await db.select().from(roles).all();

	const result: RoleWithCount[] = [];
	for (const role of rolesRows) {
		const countResult = await db
			.select({ count: sql`COUNT(*)`.as('count') })
			.from(userRoles)
			.where(eq(userRoles.roleId, role.id));
		result.push({
			...role,
			userCount: Number(countResult[0]?.count) || 0
		});
	}
	return result;
}

export async function assignRoleToUser(userId: string, roleId: string): Promise<void> {
	const role = await getRoleById(roleId);
	if (!role) {
		throw new NotFoundError('Role not found');
	}

	const existing = await db.select().from(userRoles).where(eq(userRoles.roleId, roleId));
	if (existing.length === 0) {
		await db.insert(userRoles).values({ userId, roleId });
	}
}

export async function removeRoleFromUser(userId: string, roleId: string): Promise<void> {
	await db.delete(userRoles).where(eq(userRoles.roleId, roleId));
}

export async function getUserRoles(userId: string): Promise<Role[]> {
	const rows = await db
		.select({
			id: roles.id,
			name: roles.name,
			description: roles.description,
			created_at: roles.created_at,
			updated_at: roles.updated_at
		})
		.from(userRoles)
		.innerJoin(roles, eq(userRoles.roleId, roles.id))
		.where(eq(userRoles.userId, userId));
	return rows;
}
