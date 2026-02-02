import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/**
 * Migrations meta table - tracks executed migrations (Laravel-style)
 */
export const migrations = sqliteTable("_migrations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  migration: text("migration").notNull().unique(),
  batch: integer("batch").notNull(),
  executedAt: integer("executed_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/**
 * Migration record type
 */
export type Migration = typeof migrations.$inferSelect;

/**
 * New migration record type
 */
export type NewMigration = typeof migrations.$inferInsert;
