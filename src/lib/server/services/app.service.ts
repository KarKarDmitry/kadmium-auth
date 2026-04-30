import { eq } from "drizzle-orm";
import { db } from "../db";
import { applications, type Application } from "../db/schema";
import { hashPassword, verifyPassword } from "../auth/password";
import { ConflictError, NotFoundError } from "../utils/errors";

export interface RegisterAppData {
  appId: string;
  callbackUrl: string;
  clusterName: string;
  accessKey: string;
  refreshKey: string;
}

export async function registerApp(data: RegisterAppData): Promise<Application> {
  const existing = await db
    .select()
    .from(applications)
    .where(eq(applications.appId, data.appId))
    .get();

  if (existing) {
    // Update existing application data
    const [app] = await db
      .update(applications)
      .set({
        callbackUrl: data.callbackUrl,
        clusterName: data.clusterName,
        accessKey: await hashPassword(data.accessKey),
        refreshKey: await hashPassword(data.refreshKey),
        isRegistered: 1,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(applications.appId, data.appId))
      .returning();

    console.log(`[Auth] Application ${data.appId} re-registered successfully`);
    return app;
  }

  const [app] = await db
    .insert(applications)
    .values({
      appId: data.appId,
      callbackUrl: data.callbackUrl,
      clusterName: data.clusterName,
      accessKey: await hashPassword(data.accessKey),
      refreshKey: await hashPassword(data.refreshKey),
      isRegistered: 1,
    })
    .returning();

  return app;
}

export async function unregisterApp(appId: string): Promise<void> {
  const app = await db
    .select()
    .from(applications)
    .where(eq(applications.appId, appId))
    .get();
  if (!app) {
    throw new NotFoundError("Application not found");
  }

  await db
    .update(applications)
    .set({ isRegistered: 0 })
    .where(eq(applications.appId, appId));
}

export async function getAppById(appId: string): Promise<Application | null> {
  const result = await db
    .select()
    .from(applications)
    .where(eq(applications.appId, appId))
    .get();
  return result ?? null;
}

export async function verifyAppKey(
  appId: string,
  key: string,
  keyType: "access" | "refresh",
): Promise<boolean> {
  const app = await db
    .select()
    .from(applications)
    .where(eq(applications.appId, appId))
    .get();
  if (!app || !app.isRegistered) return false;

  const hash = keyType === "access" ? app.accessKey : app.refreshKey;
  return verifyPassword(key, hash);
}

export async function updateHeartbeat(appId: string): Promise<void> {
  await db
    .update(applications)
    .set({ lastHeartbeat: new Date().toISOString() })
    .where(eq(applications.appId, appId));
}

export async function getRegisteredApps(): Promise<Application[]> {
  return db
    .select()
    .from(applications)
    .where(eq(applications.isRegistered, 1))
    .all();
}

export async function checkAppHealth(appId: string): Promise<boolean> {
  const app = await db
    .select()
    .from(applications)
    .where(eq(applications.appId, appId))
    .get();
  if (!app || !app.isRegistered) return false;

  const lastHeartbeat = app.lastHeartbeat
    ? new Date(app.lastHeartbeat).getTime()
    : 0;
  const now = Date.now();
  const healthThreshold = 60 * 1000;

  return now - lastHeartbeat < healthThreshold;
}
