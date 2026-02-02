import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";
import { migrations } from "./migrations-table";
import { sql } from "drizzle-orm";
import { readdir } from "node:fs/promises";
import { join } from "node:path";

/**
 * Migration manager configuration
 */
export interface MigrationConfig {
  /**
   * Strict mode: Terminate if pending migrations detected
   * Default: false (development mode)
   */
  strict?: boolean;

  /**
   * Auto-migrate: Automatically run pending migrations
   * Default: false (manual only)
   */
  autoMigrate?: boolean;

  /**
   * Stop on error: Stop at first migration error
   * Default: true (safe mode)
   */
  stopOnError?: boolean;
}

/**
 * Migration information
 */
interface MigrationInfo {
  filename: string;
  path: string;
}

/**
 * MigrationManager - Laravel-style migration system for Bun + Drizzle
 */
export class MigrationManager {
  private static dbPath = "app.db";
  private static migrationsDir = "drizzle";

  /**
   * Initialize migration system (for runtime use)
   *
   * @example
   * // Development: Auto-migrate on startup
   * await MigrationManager.init({ autoMigrate: true });
   *
   * @example
   * // Production: Strict mode - terminate if pending
   * await MigrationManager.init({ strict: true });
   */
  static async init(config: MigrationConfig = {}): Promise<void> {
    const { strict = false, autoMigrate = false, stopOnError = true } = config;

    // Ensure migrations table exists
    await this.ensureMigrationsTable();

    // Check for pending migrations
    const pending = await this.getPendingMigrations();

    if (pending.length === 0) {
      console.log("✅ Database is up to date");
      return;
    }

    // Strict mode: Terminate if pending migrations exist
    if (strict) {
      console.error(`❌ Pending migrations detected (${pending.length}):`);
      pending.forEach((m) => console.error(`   - ${m.filename}`));
      console.error("\n💡 Run 'bun run migrate' to apply migrations");
      process.exit(1);
    }

    // Auto-migrate mode: Run pending migrations
    if (autoMigrate) {
      console.log(`🔄 Auto-migrating ${pending.length} pending migration(s)...`);
      await this.runPending(stopOnError);
      return;
    }

    // Default: Just warn about pending migrations
    console.warn(`⚠️  Warning: ${pending.length} pending migration(s) detected`);
    console.warn("💡 Run 'bun run migrate' to apply them");
  }

  /**
   * Run all pending migrations (for CLI use)
   */
  static async runPending(stopOnError = true): Promise<void> {
    await this.ensureMigrationsTable();

    const pending = await this.getPendingMigrations();

    if (pending.length === 0) {
      console.log("✅ No pending migrations");
      return;
    }

    console.log(`📦 Found ${pending.length} pending migration(s)\n`);

    const currentBatch = await this.getNextBatch();
    let successCount = 0;

    for (const migration of pending) {
      try {
        console.log(`⏳ Running: ${migration.filename}`);
        await this.runMigration(migration, currentBatch);
        successCount++;
        console.log(`✅ Success: ${migration.filename}\n`);
      } catch (error) {
        console.error(`❌ Failed: ${migration.filename}`);
        console.error(`Error: ${error instanceof Error ? error.message : String(error)}\n`);

        if (stopOnError) {
          console.error(`🛑 Stopped at first error`);
          console.error(`📊 Applied: ${successCount}/${pending.length} migrations`);
          process.exit(1);
        }
      }
    }

    console.log(`🎉 Successfully applied ${successCount} migration(s)`);
  }

  /**
   * Get list of pending migrations
   */
  private static async getPendingMigrations(): Promise<MigrationInfo[]> {
    // Get all migration files
    const allMigrations = await this.getAllMigrationFiles();

    // Get executed migrations from database
    const sqlite = new Database(this.dbPath);
    const db = drizzle(sqlite);

    const executed = await db.select().from(migrations);
    const executedNames = new Set(executed.map((m) => m.migration));

    sqlite.close();

    // Filter out already-executed migrations
    return allMigrations.filter((m) => !executedNames.has(m.filename));
  }

  /**
   * Get all migration files from drizzle folder
   */
  private static async getAllMigrationFiles(): Promise<MigrationInfo[]> {
    try {
      const files = await readdir(this.migrationsDir);

      // Filter .sql files and sort by filename (chronological order)
      return files
        .filter((f) => f.endsWith(".sql"))
        .sort()
        .map((filename) => ({
          filename,
          path: join(this.migrationsDir, filename),
        }));
    } catch (error) {
      // If drizzle folder doesn't exist, no migrations
      return [];
    }
  }

  /**
   * Run a single migration in a transaction
   */
  private static async runMigration(
    migration: MigrationInfo,
    batch: number
  ): Promise<void> {
    const sqlite = new Database(this.dbPath);
    const db = drizzle(sqlite);

    try {
      // Read migration SQL file
      const migrationSQL = await Bun.file(migration.path).text();

      // Run migration in transaction
      await db.transaction(async (tx) => {
        // Execute migration SQL
        await tx.run(sql.raw(migrationSQL));

        // Record migration in _migrations table
        await tx.insert(migrations).values({
          migration: migration.filename,
          batch,
        });
      });
    } finally {
      sqlite.close();
    }
  }

  /**
   * Ensure _migrations table exists
   */
  private static async ensureMigrationsTable(): Promise<void> {
    const sqlite = new Database(this.dbPath);

    // Create _migrations table if it doesn't exist
    sqlite.run(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        migration TEXT NOT NULL UNIQUE,
        batch INTEGER NOT NULL,
        executed_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `);

    sqlite.close();
  }

  /**
   * Get the next batch number
   */
  private static async getNextBatch(): Promise<number> {
    const sqlite = new Database(this.dbPath);
    const db = drizzle(sqlite);

    const result = await db
      .select({ maxBatch: sql<number>`MAX(batch)` })
      .from(migrations);

    sqlite.close();

    const maxBatch = result[0]?.maxBatch ?? 0;
    return maxBatch + 1;
  }
}
