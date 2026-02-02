# Environment Configuration

**Type-safe environment variable management with singleton pattern.**

## Core Principle

**When creating a Bun project, always create:**
1. `.env` file with default configuration
2. Singleton env-config class for type-safe access

## Typed Environment Access Pattern

### Create Singleton Class (src/env-config.ts)

```typescript
/**
 * Singleton class for typed environment configuration
 */
class EnvConfig {
  private static instance: EnvConfig;

  private constructor() {
    // Private constructor prevents direct instantiation
  }

  /**
   * Get the singleton instance
   */
  static getInstance(): EnvConfig {
    if (!EnvConfig.instance) {
      EnvConfig.instance = new EnvConfig();
    }
    return EnvConfig.instance;
  }

  /**
   * Server port from environment or default 3000
   */
  get SERVER_PORT(): number {
    const port = Bun.env.SERVER_PORT;
    return port ? parseInt(port, 10) : 3000;
  }

  /**
   * Database URL (required)
   */
  get DATABASE_URL(): string {
    const url = Bun.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is required in environment");
    }
    return url;
  }

  /**
   * API key (optional)
   */
  get API_KEY(): string | undefined {
    return Bun.env.API_KEY;
  }

  /**
   * Environment mode
   */
  get NODE_ENV(): string {
    return Bun.env.NODE_ENV ?? "development";
  }

  /**
   * Application name
   */
  get APP_NAME(): string {
    return Bun.env.APP_NAME ?? "my-app";
  }
}

// Export singleton instance
export const envConfig = EnvConfig.getInstance();
```

### Create .env File

```bash
# Application Configuration
APP_NAME=my-bun-app
NODE_ENV=development

# Server Configuration
SERVER_PORT=3000

# Database Configuration (required)
DATABASE_URL=postgresql://user:pass@localhost:5432/mydb

# API Keys (optional)
# API_KEY=your_api_key_here
```

## Usage Patterns

### Basic Usage

```typescript
import { envConfig } from "./env-config";

// Type-safe access with defaults
const port = envConfig.SERVER_PORT; // number

// Required variables (throws if missing)
const dbUrl = envConfig.DATABASE_URL; // string

// Optional variables
const apiKey = envConfig.API_KEY; // string | undefined
```

### In Server Configuration

```typescript
import { serve } from "bun";
import { envConfig } from "./env-config";

const server = serve({
  routes: { /* ... */ },
  port: envConfig.SERVER_PORT,
  development: envConfig.NODE_ENV === "development",
});
```

### In Database Connection

```typescript
import { drizzle } from "drizzle-orm/bun-sqlite";
import { envConfig } from "./env-config";

export const db = drizzle(envConfig.DATABASE_URL);
```

### Conditional Logic

```typescript
import { envConfig } from "./env-config";

if (envConfig.NODE_ENV === "production") {
  // Production-only logic
  console.log("Running in production mode");
} else {
  // Development-only logic
  console.log("Running in development mode");
}
```

## Environment Variable Types

### Required Variables

**Variables that MUST be set, throw error if missing:**

```typescript
get DATABASE_URL(): string {
  const url = Bun.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required in environment");
  }
  return url;
}
```

### Optional Variables

**Variables with undefined as possible return type:**

```typescript
get API_KEY(): string | undefined {
  return Bun.env.API_KEY;
}
```

### Variables with Defaults

**Variables that fall back to default values:**

```typescript
get SERVER_PORT(): number {
  const port = Bun.env.SERVER_PORT;
  return port ? parseInt(port, 10) : 3000;
}

get LOG_LEVEL(): string {
  return Bun.env.LOG_LEVEL ?? "info";
}
```

### Boolean Variables

**Parse string environment variables as booleans:**

```typescript
get ENABLE_DEBUG(): boolean {
  return Bun.env.ENABLE_DEBUG === "true";
}

get ENABLE_CACHE(): boolean {
  const value = Bun.env.ENABLE_CACHE;
  return value !== undefined ? value === "true" : true; // Default true
}
```

### Numeric Variables

**Parse and validate numeric environment variables:**

```typescript
get MAX_CONNECTIONS(): number {
  const value = Bun.env.MAX_CONNECTIONS;
  const parsed = value ? parseInt(value, 10) : 100; // Default 100

  if (isNaN(parsed) || parsed < 1) {
    throw new Error("MAX_CONNECTIONS must be a positive number");
  }

  return parsed;
}
```

### Enum Variables

**Restrict to specific allowed values:**

```typescript
get LOG_LEVEL(): "debug" | "info" | "warn" | "error" {
  const level = Bun.env.LOG_LEVEL ?? "info";
  const allowed = ["debug", "info", "warn", "error"];

  if (!allowed.includes(level)) {
    throw new Error(`LOG_LEVEL must be one of: ${allowed.join(", ")}`);
  }

  return level as "debug" | "info" | "warn" | "error";
}
```

## Advanced Patterns

### Environment-Specific Configuration

```typescript
class EnvConfig {
  // ... existing code ...

  get isDevelopment(): boolean {
    return this.NODE_ENV === "development";
  }

  get isProduction(): boolean {
    return this.NODE_ENV === "production";
  }

  get isTest(): boolean {
    return this.NODE_ENV === "test";
  }

  /**
   * Get CORS origins based on environment
   */
  get CORS_ORIGINS(): string[] {
    if (this.isProduction) {
      return ["https://myapp.com"];
    }
    return ["http://localhost:3000", "http://localhost:5173"];
  }
}
```

### Validation on Initialization

```typescript
class EnvConfig {
  private static instance: EnvConfig;

  private constructor() {
    this.validate();
  }

  /**
   * Validate all required environment variables on startup
   */
  private validate(): void {
    const required = [
      "DATABASE_URL",
      "JWT_SECRET",
    ];

    const missing = required.filter(key => !Bun.env[key]);

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(", ")}`
      );
    }
  }

  static getInstance(): EnvConfig {
    if (!EnvConfig.instance) {
      EnvConfig.instance = new EnvConfig();
    }
    return EnvConfig.instance;
  }

  // ... rest of implementation
}
```

## Security Best Practices

**Never commit `.env` to version control:**

```bash
# .gitignore
.env
.env.local
.env.*.local
```

**Create `.env.example` template:**

```bash
# .env.example
APP_NAME=my-app
NODE_ENV=development
SERVER_PORT=3000
DATABASE_URL=
API_KEY=
```

**Document required variables in README:**

```markdown
## Environment Variables

Copy `.env.example` to `.env` and configure:

- `DATABASE_URL` (required) - PostgreSQL connection string
- `API_KEY` (optional) - Third-party API key
- `SERVER_PORT` (optional, default: 3000) - Server port
```

## Testing Configuration

**Override environment for tests:**

```typescript
// In test setup
Bun.env.NODE_ENV = "test";
Bun.env.DATABASE_URL = "sqlite::memory:";
Bun.env.SERVER_PORT = "3001";

// Reset after tests
import { envConfig } from "./env-config";
// Create new instance with test config
```
