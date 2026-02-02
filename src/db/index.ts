import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";

/**
 * SQLite database connection using Bun's native driver
 */
const sqlite = new Database("app.db");

/**
 * Drizzle ORM database instance
 */
export const db = drizzle(sqlite);
