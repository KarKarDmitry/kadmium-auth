import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from ".";

export async function runMigrations() {
    migrate(db, {
        migrationsFolder: "./drizzle"
    })
}