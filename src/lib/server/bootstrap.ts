import {  } from 'drizzle-orm'
import { initializeAdmin } from "./services/init.service";
import { runMigrations } from './db/migrate';

export default async function bootstrap() {
    await runMigrations();
    await initializeAdmin();
}