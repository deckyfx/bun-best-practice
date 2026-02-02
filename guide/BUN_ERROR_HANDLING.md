# Error Handling

**Go-style error handling for type-safe error management.**

## Core Principle

**Prefer Go-style error handling over try-catch blocks.**

**Reason:** `catch` always gives error with type `any`, which violates type safety principles.

## Error Type Rules

### Always Use Error Instances

**NEVER throw non-Error types.** Always throw `Error` instances or custom errors extending `Error`.

**Must declare custom Error classes extending `Error` type if needed.**

**Use factory pattern for clean API and type safety:**

```typescript
// ✅ Good - Custom error classes with factory pattern
class ValidationError extends Error {
  field?: string;

  constructor(message?: string) {
    super(message);
    this.name = "ValidationError";
  }

  /**
   * Create and throw validation error
   */
  static throw(message: string, field?: string): never {
    const error = new ValidationError(message);
    if (field) error.field = field;
    throw error;
  }

  /**
   * Create validation error without throwing
   */
  static create(message: string, field?: string): ValidationError {
    const error = new ValidationError(message);
    if (field) error.field = field;
    return error;
  }
}

class NetworkError extends Error {
  statusCode?: number;

  constructor(message?: string) {
    super(message);
    this.name = "NetworkError";
  }

  static throw(message: string, statusCode: number): never {
    const error = new NetworkError(message);
    error.statusCode = statusCode;
    throw error;
  }

  static create(message: string, statusCode: number): NetworkError {
    const error = new NetworkError(message);
    error.statusCode = statusCode;
    return error;
  }
}

class DatabaseError extends Error {
  query?: string;

  constructor(message?: string) {
    super(message);
    this.name = "DatabaseError";
  }

  static throw(message: string, query?: string): never {
    const error = new DatabaseError(message);
    if (query) error.query = query;
    throw error;
  }

  static create(message: string, query?: string): DatabaseError {
    const error = new DatabaseError(message);
    if (query) error.query = query;
    return error;
  }
}

// ❌ Bad - Non-Error types
throw "Something went wrong"; // Don't do this
throw { error: "Failed" };    // Don't do this
```

**Why factory pattern?**

✅ **Clean API** - `ValidationError.throw("message", "field")` is cleaner than `throw new ValidationError(...)`
✅ **Type safety** - Constructor only takes optional message, satisfying type constraints
✅ **Flexibility** - `.throw()` for immediate errors, `.create()` for deferred errors
✅ **Additional properties** - Set properties via factory without constructor complexity

**Usage examples:**

```typescript
// Throw immediately
ValidationError.throw("User ID is required", "userId");

// Create without throwing (for return values)
return ValidationError.create("Invalid email format", "email");

// Network error with status code
NetworkError.throw("Service unavailable", 503);

// Database error with query
DatabaseError.throw("Query failed", "SELECT * FROM users");
```

### Fail-Fast for Programming Bugs

**Unexpected errors MUST re-throw (fail-fast for programming bugs).**

```typescript
function catchErrorTyped<T, E extends new (message?: string) => Error>(
  promise: Promise<T>,
  errorToCatch?: E[],
): Promise<[undefined, T] | [InstanceType<E>]> {
  return promise
    .then((data) => [undefined, data] as [undefined, T])
    .catch((error) => {
      if (errorToCatch === undefined) {
        return [error];
      }
      if (errorToCatch.some((e) => error instanceof e)) {
        return [error];
      }
      throw error; // Re-throw unexpected errors ← CRITICAL
    });
}
```

## Go-Style Error Handling Patterns

### Async Error Handling

#### Simple Version

**Basic async error handling without type safety:**

```typescript
function catchError<T>(promise: Promise<T>): Promise<[undefined, T] | [Error]> {
  return promise
    .then((data) => {
      return [undefined, data] as [undefined, T];
    })
    .catch((error) => [error]);
}

// Usage
const [error, data] = await catchError(fetchUser());
if (error) {
  console.error("Failed to fetch user:", error);
  return;
}
// Use data safely here
console.log(data.name);
```

#### Type-Safe Version (Recommended)

**Type-safe async error handling with expected error types:**

```typescript
function catchErrorTyped<T, E extends new (message?: string) => Error>(
  promise: Promise<T>,
  errorToCatch?: E[],
): Promise<[undefined, T] | [InstanceType<E>]> {
  return promise
    .then((data) => {
      return [undefined, data] as [undefined, T];
    })
    .catch((error) => {
      if (errorToCatch === undefined) {
        return [error];
      }
      if (errorToCatch.some((e) => error instanceof e)) {
        return [error];
      }
      throw error; // Re-throw unexpected errors
    });
}

// Usage with custom errors
const [error, user] = await catchErrorTyped(
  fetchUser(id),
  [ValidationError, NetworkError]
);

if (error) {
  if (error instanceof ValidationError) {
    return Response.json(
      { error: "Invalid user ID" },
      { status: 400 }
    );
  } else if (error instanceof NetworkError) {
    return Response.json(
      { error: "Service unavailable" },
      { status: error.statusCode }
    );
  }
  return;
}

// Use user safely here
console.log(user.name);
```

### Sync Error Handling

#### Simple Version

**Basic sync error handling:**

```typescript
function catchErrorSync<T>(fn: () => T): [undefined, T] | [Error] {
  try {
    const data = fn();
    return [undefined, data];
  } catch (error) {
    return [error instanceof Error ? error : new Error(String(error))];
  }
}

// Usage
const [error, result] = catchErrorSync(() => JSON.parse(jsonString));
if (error) {
  console.error("Failed to parse JSON:", error);
  return;
}
// Use result safely here
console.log(result);
```

#### Type-Safe Version (Recommended)

**Type-safe sync error handling:**

```typescript
function catchErrorTypedSync<T, E extends new (message?: string) => Error>(
  fn: () => T,
  errorToCatch?: E[],
): [undefined, T] | [InstanceType<E>] {
  try {
    const data = fn();
    return [undefined, data];
  } catch (error) {
    if (errorToCatch === undefined) {
      return [error instanceof Error ? error : new Error(String(error))] as [InstanceType<E>];
    }
    if (errorToCatch.some((e) => error instanceof e)) {
      return [error as InstanceType<E>];
    }
    throw error; // Re-throw unexpected errors
  }
}

// Usage with custom errors
const [error, data] = catchErrorTypedSync(
  () => parseConfig(configString),
  [ValidationError, ParseError]
);

if (error) {
  if (error instanceof ValidationError) {
    console.error("Invalid configuration:", error.message);
  } else if (error instanceof ParseError) {
    console.error("Failed to parse:", error.message);
  }
  return;
}

// Use data safely here
```

## Helper Functions Location

**Create error handling helpers in a dedicated file:**

```
src/
├── lib/
│   └── error-handler.ts  # catchError, catchErrorTyped, etc.
└── errors/
    └── custom-errors.ts   # ValidationError, NetworkError, etc.
```

**src/errors/custom-errors.ts:**

```typescript
/**
 * Base application error
 */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Validation error for invalid input
 */
export class ValidationError extends AppError {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = "ValidationError";
  }
}

/**
 * Network error for HTTP failures
 */
export class NetworkError extends AppError {
  constructor(message: string, public statusCode: number) {
    super(message);
    this.name = "NetworkError";
  }
}

/**
 * Database error for DB operations
 */
export class DatabaseError extends AppError {
  constructor(message: string, public query?: string) {
    super(message);
    this.name = "DatabaseError";
  }
}

/**
 * Authentication error
 */
export class AuthError extends AppError {
  constructor(message: string = "Unauthorized") {
    super(message);
    this.name = "AuthError";
  }
}

/**
 * Not found error
 */
export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`);
    this.name = "NotFoundError";
  }
}
```

**src/lib/error-handler.ts:**

```typescript
/**
 * Simple async error handler
 */
export function catchError<T>(
  promise: Promise<T>
): Promise<[undefined, T] | [Error]> {
  return promise
    .then((data) => [undefined, data] as [undefined, T])
    .catch((error) => [error]);
}

/**
 * Type-safe async error handler with expected error types
 */
export function catchErrorTyped<T, E extends new (message?: string) => Error>(
  promise: Promise<T>,
  errorToCatch?: E[],
): Promise<[undefined, T] | [InstanceType<E>]> {
  return promise
    .then((data) => [undefined, data] as [undefined, T])
    .catch((error) => {
      if (errorToCatch === undefined) {
        return [error];
      }
      if (errorToCatch.some((e) => error instanceof e)) {
        return [error];
      }
      throw error;
    });
}

/**
 * Simple sync error handler
 */
export function catchErrorSync<T>(fn: () => T): [undefined, T] | [Error] {
  try {
    const data = fn();
    return [undefined, data];
  } catch (error) {
    return [error instanceof Error ? error : new Error(String(error))];
  }
}

/**
 * Type-safe sync error handler
 */
export function catchErrorTypedSync<T, E extends new (message?: string) => Error>(
  fn: () => T,
  errorToCatch?: E[],
): [undefined, T] | [InstanceType<E>] {
  try {
    const data = fn();
    return [undefined, data];
  } catch (error) {
    if (errorToCatch === undefined) {
      return [error instanceof Error ? error : new Error(String(error))] as [InstanceType<E>];
    }
    if (errorToCatch.some((e) => error instanceof e)) {
      return [error as InstanceType<E>];
    }
    throw error;
  }
}
```

## Usage in API Handlers

### Basic Web Server

```typescript
import { serve } from "bun";
import { catchErrorTyped } from "./lib/error-handler";
import { ValidationError, DatabaseError } from "./errors/custom-errors";
import { UserStore } from "./stores/user-store";

const server = serve({
  routes: {
    "/api/users/:id": async (req) => {
      const { id } = req.params;

      // Go-style error handling
      const [error, user] = await catchErrorTyped(
        UserStore.findById(id),
        [ValidationError, DatabaseError]
      );

      if (error) {
        if (error instanceof ValidationError) {
          return Response.json(
            { error: error.message },
            { status: 400 }
          );
        } else if (error instanceof DatabaseError) {
          return Response.json(
            { error: "Database error" },
            { status: 500 }
          );
        }
      }

      if (!user) {
        return Response.json(
          { error: "User not found" },
          { status: 404 }
        );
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
import { catchErrorTyped } from "./lib/error-handler";
import { ValidationError, NotFoundError } from "./errors/custom-errors";
import { UserStore } from "./stores/user-store";

const app = new Elysia()
  .get("/api/users/:id", async ({ params: { id } }) => {
    const [error, user] = await catchErrorTyped(
      UserStore.findById(id),
      [ValidationError, NotFoundError]
    );

    if (error) {
      if (error instanceof ValidationError) {
        return {
          error: error.message,
          status: 400,
        };
      } else if (error instanceof NotFoundError) {
        return {
          error: error.message,
          status: 404,
        };
      }
    }

    return user;
  })
  .listen(3000);
```

## Error Handling Best Practices

### Handle Errors at Appropriate Level

```typescript
// ❌ Bad - Catch errors too early
async function getUser(id: string): Promise<User | null> {
  try {
    return await db.findById(id);
  } catch (error) {
    console.error(error); // Too early!
    return null;
  }
}

// ✅ Good - Let errors bubble up with factory pattern
async function getUser(id: string): Promise<User> {
  const user = await db.findById(id);
  if (!user) {
    NotFoundError.throw("User");  // Clean factory API
  }
  return user;
}

// Handle at API level
const [error, user] = await catchErrorTyped(
  getUser(id),
  [NotFoundError, DatabaseError]
);
```

### Provide Context in Errors

**Use factory pattern for clean error creation with context:**

```typescript
class ValidationError extends Error {
  field?: string;
  value?: unknown;

  constructor(message?: string) {
    super(message);
    this.name = "ValidationError";
  }

  static throw(message: string, field?: string, value?: unknown): never {
    const error = new ValidationError(message);
    if (field) error.field = field;
    if (value !== undefined) error.value = value;
    throw error;
  }

  static create(message: string, field?: string, value?: unknown): ValidationError {
    const error = new ValidationError(message);
    if (field) error.field = field;
    if (value !== undefined) error.value = value;
    return error;
  }
}

// Usage - Clean and type-safe
if (age < 0) {
  ValidationError.throw("Age must be positive", "age", age);
}

// Or create without throwing
const error = ValidationError.create("Invalid email", "email", userInput);
return error;
```

### Log Errors Appropriately

```typescript
const [error, user] = await catchErrorTyped(
  fetchUser(id),
  [ValidationError, NetworkError]
);

if (error) {
  // Log for debugging
  console.error("Failed to fetch user:", {
    error: error.message,
    id,
    stack: error.stack,
  });

  // Return user-friendly message
  return Response.json(
    { error: "Failed to fetch user" },
    { status: 500 }
  );
}
```
