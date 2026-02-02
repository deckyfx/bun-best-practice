# Database Access

**Database integration with Drizzle ORM, Repository Store pattern, and Laravel-style migrations.**

## Core Principles

**Use Drizzle ORM as default unless explicitly overridden.**

**Use Repository Store architecture pattern for all database operations.**

**Use MigrationManager for Laravel-style migration workflow on top of Drizzle.**

## Quick Start

```bash
# 1. Install Drizzle
bun add drizzle-orm
bun add -d drizzle-kit

# 2. Add database driver (choose one)
bun add better-sqlite3           # SQLite
bun add postgres                 # PostgreSQL
bun add mysql2                   # MySQL

# 3. Create schema and generate migrations
bun run db:generate

# 4. Run migrations
bun run migrate
```

## Repository Store Pattern

### Why Repository Pattern?

**All database operations MUST use Store classes (Repository pattern).**

**Key Principles:**
1. **Single Source of Truth** - Centralized database operations and business logic
2. **Static Class Pattern** - Static methods, no instantiation needed
3. **Business Logic Enforcement** - Rules enforced in one place
4. **Type Safety** - Full TypeScript support with proper return types
5. **DRY Principle** - Avoid duplicating SQL queries across codebase

**Benefits:**

✅ Centralized database operations
✅ Business logic in one place
✅ Easy to test and mock
✅ Type-safe queries
✅ Consistent error handling
✅ No SQL duplication

## Setup Drizzle ORM

### Install Dependencies

**For SQLite (Bun Native):**
```bash
bun add drizzle-orm
bun add -d drizzle-kit
```

**For PostgreSQL:**
```bash
bun add drizzle-orm postgres
bun add -d drizzle-kit
```

**For MySQL:**
```bash
bun add drizzle-orm mysql2
bun add -d drizzle-kit
```

### Directory Structure

```
src/
├── db/
│   ├── index.ts                  # Database connection
│   ├── schema.ts                 # Database schema
│   ├── migration-manager.ts      # Migration manager (template)
│   └── migrate.ts                # CLI migration runner
├── stores/                       # Repository stores
│   ├── user-store.ts
│   └── post-store.ts
└── server.ts
```

### Database Connection (src/db/index.ts)

**SQLite (Bun Native):**

```typescript
import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";

const sqlite = new Database("app.db");
export const db = drizzle(sqlite);
```

**PostgreSQL:**

```typescript
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { envConfig } from "../env-config";

const client = postgres(envConfig.DATABASE_URL);
export const db = drizzle(client);
```

**MySQL:**

```typescript
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { envConfig } from "../env-config";

const connection = await mysql.createConnection(envConfig.DATABASE_URL);
export const db = drizzle(connection);
```

### Database Schema (src/db/schema.ts)

**SQLite Example:**

```typescript
import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Export types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
```

**PostgreSQL Example:**

```typescript
import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
```

### Drizzle Config (drizzle.config.ts)

**SQLite:**

```typescript
import type { Config } from "drizzle-kit";

export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: "app.db",
  },
} satisfies Config;
```

**PostgreSQL:**

```typescript
import type { Config } from "drizzle-kit";
import { envConfig } from "./src/env-config";

export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: envConfig.DATABASE_URL,
  },
} satisfies Config;
```

## Laravel-Style Migration Manager

**MigrationManager = Workflow layer on top of Drizzle's migration system.**

### Features

✅ **Runtime initialization** - Auto-check on app startup
✅ **Strict mode** - Terminate if pending migrations (production safety)
✅ **Auto-migrate** - Auto-run in development
✅ **Drizzle-based** - Uses Drizzle's proven migration system
✅ **Dialect-agnostic** - Works with PostgreSQL, MySQL, SQLite

### Migration Manager Template (src/db/migration-manager.ts)

```typescript
// Choose import based on your database:
// SQLite (Bun Native):
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { Database } from "bun:sqlite";

// PostgreSQL:
// import { drizzle } from "drizzle-orm/postgres-js";
// import { migrate } from "drizzle-orm/postgres-js/migrator";
// import postgres from "postgres";

// MySQL:
// import { drizzle } from "drizzle-orm/mysql2";
// import { migrate } from "drizzle-orm/mysql2/migrator";
// import mysql from "mysql2/promise";

import { sql } from "drizzle-orm";
import { readdir } from "node:fs/promises";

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
}

/**
 * MigrationManager - Workflow layer on top of Drizzle migrations
 *
 * Adds Laravel-style features:
 * - Runtime initialization with strict/auto-migrate modes
 * - Better CLI experience
 * - Production safety checks
 *
 * Uses Drizzle's built-in migration system under the hood.
 */
export class MigrationManager {
  // Adjust these based on your database
  private static dbPath = "app.db";  // For SQLite
  // private static dbUrl = process.env.DATABASE_URL;  // For PostgreSQL/MySQL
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
    const { strict = false, autoMigrate = false } = config;

    // Check if migration files exist
    const hasMigrations = await this.hasMigrationFiles();
    if (!hasMigrations) {
      console.log("ℹ️  No migration files found");
      return;
    }

    // Check for pending migrations
    const pendingCount = await this.getPendingCount();

    if (pendingCount === 0) {
      console.log("✅ Database is up to date");
      return;
    }

    // Strict mode: Terminate if pending migrations exist
    if (strict) {
      console.error(`❌ ${pendingCount} pending migration(s) detected`);
      console.error("💡 Run 'bun run migrate' to apply migrations");
      process.exit(1);
    }

    // Auto-migrate mode: Run pending migrations
    if (autoMigrate) {
      console.log(`🔄 Auto-migrating ${pendingCount} pending migration(s)...`);
      await this.runMigrations();
      console.log("✅ Auto-migration completed");
      return;
    }

    // Default: Just warn about pending migrations
    console.warn(`⚠️  Warning: ${pendingCount} pending migration(s) detected`);
    console.warn("💡 Run 'bun run migrate' to apply them");
  }

  /**
   * Run all pending migrations (for CLI use)
   * Uses Drizzle's migrate() under the hood
   */
  static async runMigrations(): Promise<void> {
    console.log("🚀 Running migrations...\n");

    // Choose connection based on your database:

    // SQLite (Bun Native):
    const sqlite = new Database(this.dbPath);
    const db = drizzle(sqlite);

    // PostgreSQL:
    // const client = postgres(this.dbUrl);
    // const db = drizzle(client);

    // MySQL:
    // const connection = await mysql.createConnection(this.dbUrl);
    // const db = drizzle(connection);

    try {
      // Use Drizzle's migrate() - handles tracking automatically
      await migrate(db, { migrationsFolder: this.migrationsDir });
      console.log("\n🎉 Migrations completed successfully");
    } catch (error) {
      console.error("\n❌ Migration failed:", error);
      throw error;
    } finally {
      // Close connection based on your database:
      sqlite.close();           // SQLite
      // await client.end();    // PostgreSQL
      // await connection.end(); // MySQL
    }
  }

  /**
   * Check if migration files exist
   */
  private static async hasMigrationFiles(): Promise<boolean> {
    try {
      const files = await readdir(this.migrationsDir);
      return files.some((f) => f.endsWith(".sql"));
    } catch {
      return false;
    }
  }

  /**
   * Get count of pending migrations
   * Compares migration files vs Drizzle's tracking table
   */
  private static async getPendingCount(): Promise<number> {
    try {
      // Get all migration files
      const files = await readdir(this.migrationsDir);
      const migrationFiles = files.filter((f) => f.endsWith(".sql")).sort();

      if (migrationFiles.length === 0) {
        return 0;
      }

      // Choose connection based on your database:
      const sqlite = new Database(this.dbPath);
      const db = drizzle(sqlite);

      // PostgreSQL:
      // const client = postgres(this.dbUrl);
      // const db = drizzle(client);

      try {
        // Query Drizzle's tracking table
        const applied = await db.all<{ hash: string; created_at: number }>(
          sql`SELECT hash, created_at FROM __drizzle_migrations ORDER BY created_at`
        );

        sqlite.close();
        // await client.end();  // PostgreSQL

        // Compare counts
        return migrationFiles.length - applied.length;
      } catch (error) {
        // If __drizzle_migrations doesn't exist, all migrations are pending
        sqlite.close();
        // await client.end();  // PostgreSQL
        return migrationFiles.length;
      }
    } catch {
      return 0;
    }
  }
}
```

### CLI Migration Runner (src/db/migrate.ts)

```typescript
import { MigrationManager } from "./migration-manager";

/**
 * CLI migration runner
 * Usage: bun run migrate
 *
 * Uses Drizzle's migrate() under the hood with better UX
 */
async function runMigrations(): Promise<void> {
  await MigrationManager.runMigrations();
}

runMigrations().catch((error) => {
  console.error("Error:", error);
  process.exit(1);
});
```

### Package.json Scripts

```json
{
  "scripts": {
    "dev": "bun run src/index.ts",
    "migrate": "bun run src/db/migrate.ts",
    "db:generate": "drizzle-kit generate",
    "db:studio": "drizzle-kit studio"
  }
}
```

## Usage Examples

### Development Setup

**Auto-migrate on startup (src/index.ts):**

```typescript
import { MigrationManager } from "./db/migration-manager";
import { envConfig } from "./env-config";

async function main() {
  // Initialize migrations
  await MigrationManager.init({
    autoMigrate: envConfig.NODE_ENV === "development",
    strict: envConfig.NODE_ENV === "production",
  });

  console.log("🚀 Application started!");
}

main();
```

### Production Setup

**Strict mode - terminates if pending migrations:**

```typescript
// Production startup
await MigrationManager.init({ strict: true });

// If pending migrations exist:
// ❌ 2 pending migration(s) detected
// 💡 Run 'bun run migrate' to apply migrations
// [Exit code 1]
```

### Manual Migration Workflow

```bash
# 1. Modify schema (src/db/schema.ts)
# 2. Generate migration
bun run db:generate

# 3. Review generated SQL in drizzle/ folder
# 4. Apply migrations
bun run migrate
```

## Store Pattern Implementation

### Basic Store (src/stores/user-store.ts)

```typescript
import { db } from "../db";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";
import type { User, NewUser } from "../db/schema";

/**
 * UserStore - Repository for user database operations
 */
export class UserStore {
  /**
   * Find user by ID
   */
  static async findById(id: number): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return result[0] ?? null;
  }

  /**
   * Find user by username
   */
  static async findByUsername(username: string): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    return result[0] ?? null;
  }

  /**
   * Get all users
   */
  static async findAll(): Promise<User[]> {
    return await db.select().from(users);
  }

  /**
   * Create new user
   */
  static async create(data: NewUser): Promise<User> {
    const result = await db.insert(users).values(data).returning();
    const user = result[0];

    if (!user) {
      throw new Error("Failed to create user");
    }

    return user;
  }

  /**
   * Update user by ID
   */
  static async update(id: number, data: Partial<NewUser>): Promise<User | null> {
    const result = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();

    return result[0] ?? null;
  }

  /**
   * Delete user by ID
   */
  static async delete(id: number): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }
}
```

### Store with Business Logic

**Authentication with Bun password hashing:**

```typescript
import { UserStore } from "./user-store";

/**
 * AuthStore - Handles user authentication
 */
export class AuthStore {
  /**
   * Sign up new user with password hashing
   */
  static async signup(
    username: string,
    email: string,
    password: string
  ): Promise<User> {
    // Hash password using Bun's native password hashing
    const hashedPassword = await Bun.password.hash(password);

    return await UserStore.create({
      username,
      email,
      password: hashedPassword,
    });
  }

  /**
   * Sign in user with password verification
   */
  static async signin(username: string, password: string): Promise<User | null> {
    const user = await UserStore.findByUsername(username);

    if (!user) {
      return null;
    }

    // Verify password using Bun's native password verification
    const isValid = await Bun.password.verify(password, user.password);

    if (!isValid) {
      return null;
    }

    return user;
  }
}
```

## Usage in API Handlers

### Basic Web Server

```typescript
import { serve } from "bun";
import { UserStore } from "./stores/user-store";

const server = serve({
  routes: {
    "/api/users/:id": async (req) => {
      const { id } = req.params;
      const user = await UserStore.findById(parseInt(id));

      if (!user) {
        return Response.json({ error: "User not found" }, { status: 404 });
      }

      return Response.json(user);
    },
  },
  port: 3000,
});
```

### ElysiaJS Server

```typescript
import { Elysia } from "elysia";
import { UserStore } from "./stores/user-store";

const app = new Elysia()
  .get("/api/users/:id", async ({ params: { id } }) => {
    const user = await UserStore.findById(parseInt(id));

    if (!user) {
      return { error: "User not found" };
    }

    return user;
  })
  .listen(3000);
```

## Migration Workflow Summary

**Development:**
```bash
# Auto-migrate on every startup
await MigrationManager.init({ autoMigrate: true });
```

**Production:**
```bash
# 1. Manual migration before deployment
bun run migrate

# 2. Strict check on startup (terminates if pending)
await MigrationManager.init({ strict: true });
```

**CLI:**
```bash
# Generate migration from schema changes
bun run db:generate

# Apply migrations manually
bun run migrate

# Visual database browser
bun run db:studio
```

## Best Practices

✅ **Always use Store classes** - No direct database queries in routes
✅ **Type-safe operations** - Leverage Drizzle's type inference
✅ **Test migrations** - Test in dev before production
✅ **Strict mode in prod** - Catch pending migrations early
✅ **Auto-migrate in dev** - Faster development iteration
✅ **Use Bun native features** - `Bun.password` for hashing, `bun:sqlite` for SQLite

## Troubleshooting

**"No migration files found":**
- Run `bun run db:generate` first to create migrations

**"Pending migrations detected" in production:**
- Run `bun run migrate` before deploying
- Ensure CI/CD runs migrations

**Type errors in Store classes:**
- Run `bun run typecheck` after schema changes
- Regenerate migrations with `bun run db:generate`
