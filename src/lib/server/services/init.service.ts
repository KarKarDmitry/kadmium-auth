import { db } from '../db';
import { users, roles, userRoles } from '../db/schema';
import { eq } from 'drizzle-orm';
import { hashPassword } from '../auth/password';
import { ADMIN_PASSWORD } from '../utils/constants';
import { sql } from 'drizzle-orm';

export async function initializeAdmin(): Promise<void> {
	// Create admin role first
	const existingRole = await db.select().from(roles).where(eq(roles.name, 'admin')).get();

	if (!existingRole) {
		await db.insert(roles).values({
			name: 'admin',
			description: 'Administrator role with full access'
		});
		console.log('[Init] Created default role: admin');
	}

	// Get the role id
	const adminRole = await db.select().from(roles).where(eq(roles.name, 'admin')).get();
	if (!adminRole) {
		console.error('[Init] Failed to create admin role');
		return;
	}

	// Create admin user
	const adminUser = await db.select().from(users).where(eq(users.username, 'admin')).get();

	if (!adminUser) {
		const passwordHash = await hashPassword(ADMIN_PASSWORD);
		const [newUser] = await db.insert(users).values({
			username: 'admin',
			email: 'admin@local',
			passwordHash,
			isActive: 1
		}).returning();

		// Assign admin role to user
		await db.insert(userRoles).values({
			userId: newUser.id,
			roleId: adminRole.id
		});

		console.log('[Init] Created default admin user: admin with admin role');
	}
}