import { eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { groups, userGroups, type Group } from '../db/schema';
import { ConflictError, NotFoundError } from '../utils/errors';

export interface CreateGroupData {
	name: string;
	description?: string;
}

export interface UpdateGroupData {
	name?: string;
	description?: string;
}

export interface GroupWithCount extends Group {
	userCount: number;
}

export async function createGroup(data: CreateGroupData): Promise<Group> {
	const existing = await db.select().from(groups).where(eq(groups.name, data.name)).get();
	if (existing) {
		throw new ConflictError('Group already exists');
	}

	const [group] = await db.insert(groups).values(data).returning();
	return group;
}

export async function getGroupById(id: string): Promise<Group | null> {
	const result = await db.select().from(groups).where(eq(groups.id, id)).get();
	return result ?? null;
}

export async function getGroupByName(name: string): Promise<Group | null> {
	const result = await db.select().from(groups).where(eq(groups.name, name)).get();
	return result ?? null;
}

export async function updateGroup(id: string, data: UpdateGroupData): Promise<Group> {
	const group = await getGroupById(id);
	if (!group) {
		throw new NotFoundError('Group not found');
	}

	if (data.name && data.name !== group.name) {
		const existing = await getGroupByName(data.name);
		if (existing) {
			throw new ConflictError('Group name already exists');
		}
	}

	const [updated] = await db.update(groups).set(data).where(eq(groups.id, id)).returning();
	return updated;
}

export async function deleteGroup(id: string): Promise<void> {
	const group = await getGroupById(id);
	if (!group) {
		throw new NotFoundError('Group not found');
	}

	const members = await db.select().from(userGroups).where(eq(userGroups.groupId, id)).get();
	if (members) {
		throw new ConflictError('Group has members');
	}

	await db.delete(groups).where(eq(groups.id, id));
}

export async function getAllGroups(): Promise<GroupWithCount[]> {
	const groupsRows = await db.select().from(groups).all();

	const result: GroupWithCount[] = [];
	for (const group of groupsRows) {
		const countResult = await db
			.select({ count: sql`COUNT(*)`.as('count') })
			.from(userGroups)
			.where(eq(userGroups.groupId, group.id));
		result.push({
			...group,
			userCount: Number(countResult[0]?.count) || 0
		});
	}
	return result;
}

export async function addUserToGroup(userId: string, groupId: string): Promise<void> {
	const group = await getGroupById(groupId);
	if (!group) {
		throw new NotFoundError('Group not found');
	}

	const existing = await db.select().from(userGroups).where(eq(userGroups.groupId, groupId));
	if (existing.length === 0) {
		await db.insert(userGroups).values({ userId, groupId });
	}
}

export async function removeUserFromGroup(userId: string, groupId: string): Promise<void> {
	await db.delete(userGroups).where(eq(userGroups.groupId, groupId));
}

export async function getUserGroups(userId: string): Promise<Group[]> {
	const rows = await db
		.select({
			id: groups.id,
			name: groups.name,
			description: groups.description,
			created_at: groups.created_at,
			updated_at: groups.updated_at
		})
		.from(userGroups)
		.innerJoin(groups, eq(userGroups.groupId, groups.id))
		.where(eq(userGroups.userId, userId));
	return rows;
}
