# Type-Safe Event Emitters

**Build type-safe event systems with compile-time checking and runtime validation.**

## Core Principles

**Use TypeBox for both type inference and runtime validation.**

**Template pattern, not singleton** - Create domain-specific event emitters by extending a generic base class.

**Full type safety** - TypeScript autocomplete for event names and payloads.

**Runtime validation** - TypeBox schemas validate payloads at runtime.

## Generic Base Class

**Create a reusable `TypedEventEmitter<TSchemas>` base class:**

```typescript
import { EventEmitter } from "node:events";
import { type TSchema, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

/**
 * Event handler function type
 */
type EventHandler<TPayload> = (payload: TPayload) => void | Promise<void>;

/**
 * Event schema map type
 */
type EventSchemaMap = Record<string, TSchema>;

/**
 * Extract TypeScript types from TypeBox schemas
 */
type EventTypes<TSchemas extends EventSchemaMap> = {
  [K in keyof TSchemas]: Static<TSchemas[K]>;
};

/**
 * TypedEventEmitter - Type-safe event emitter with runtime validation
 *
 * Features:
 * - Compile-time type safety for event names and payloads
 * - Runtime validation using TypeBox schemas
 * - Full TypeScript autocomplete
 * - Extends Node.js EventEmitter
 *
 * @template TSchemas - Event schema map (TypeBox schemas)
 *
 * @example
 * ```typescript
 * const UserEventSchemas = {
 *   'created': Type.Object({
 *     id: Type.String(),
 *     username: Type.String(),
 *   }),
 *   'deleted': Type.Object({
 *     id: Type.String(),
 *   }),
 * } as const;
 *
 * class UserEvents extends TypedEventEmitter<typeof UserEventSchemas> {
 *   constructor() {
 *     super(UserEventSchemas);
 *   }
 * }
 *
 * const events = new UserEvents();
 * events.on('created', (payload) => {
 *   console.log(payload.username); // ✅ Type-safe!
 * });
 *
 * events.emit('created', { id: '123', username: 'john' }); // ✅ Validated!
 * ```
 */
export class TypedEventEmitter<TSchemas extends EventSchemaMap> {
  private emitter: EventEmitter;
  private schemas: TSchemas;

  constructor(schemas: TSchemas) {
    this.emitter = new EventEmitter();
    this.schemas = schemas;
  }

  /**
   * Register an event listener
   *
   * @param event - Event name (autocompleted from schema)
   * @param handler - Event handler with typed payload
   */
  on<K extends keyof TSchemas & string>(
    event: K,
    handler: EventHandler<EventTypes<TSchemas>[K]>
  ): this {
    this.emitter.on(event, handler as (...args: unknown[]) => void);
    return this;
  }

  /**
   * Register a one-time event listener
   *
   * @param event - Event name (autocompleted from schema)
   * @param handler - Event handler with typed payload
   */
  once<K extends keyof TSchemas & string>(
    event: K,
    handler: EventHandler<EventTypes<TSchemas>[K]>
  ): this {
    this.emitter.once(event, handler as (...args: unknown[]) => void);
    return this;
  }

  /**
   * Remove an event listener
   *
   * @param event - Event name (autocompleted from schema)
   * @param handler - Event handler to remove
   */
  off<K extends keyof TSchemas & string>(
    event: K,
    handler: EventHandler<EventTypes<TSchemas>[K]>
  ): this {
    this.emitter.off(event, handler as (...args: unknown[]) => void);
    return this;
  }

  /**
   * Emit an event with runtime validation
   *
   * @param event - Event name (autocompleted from schema)
   * @param payload - Event payload (type-checked and validated)
   * @throws {Error} If payload doesn't match schema
   */
  emit<K extends keyof TSchemas & string>(
    event: K,
    payload: EventTypes<TSchemas>[K]
  ): boolean {
    // Runtime validation using TypeBox
    const schema = this.schemas[event];
    if (!schema) {
      throw new Error(`Event "${String(event)}" is not registered`);
    }

    // Validate payload against schema
    if (!Value.Check(schema, payload)) {
      const errors = [...Value.Errors(schema, payload)];
      throw new Error(
        `Invalid payload for event "${String(event)}": ${JSON.stringify(errors, null, 2)}`
      );
    }

    // Emit the event
    return this.emitter.emit(event, payload);
  }

  /**
   * Remove all listeners for an event
   *
   * @param event - Event name (autocompleted from schema)
   */
  removeAllListeners<K extends keyof TSchemas & string>(event?: K): this {
    this.emitter.removeAllListeners(event);
    return this;
  }

  /**
   * Get listener count for an event
   *
   * @param event - Event name (autocompleted from schema)
   */
  listenerCount<K extends keyof TSchemas & string>(event: K): number {
    return this.emitter.listenerCount(event);
  }
}
```

**File location:** `src/lib/typed-event-emitter.ts`

## Domain-Specific Event Emitters

**Create domain-specific event emitters by extending the base class:**

### User Events Example

```typescript
import { Type } from "@sinclair/typebox";
import { TypedEventEmitter } from "../lib/typed-event-emitter";

/**
 * User event schemas using TypeBox
 */
export const UserEventSchemas = {
  /**
   * Emitted when a new user is created
   */
  "user:created": Type.Object({
    id: Type.String(),
    username: Type.String(),
    email: Type.String(),
    createdAt: Type.String(),
  }),

  /**
   * Emitted when a user is updated
   */
  "user:updated": Type.Object({
    id: Type.String(),
    changes: Type.Array(Type.String()),
  }),

  /**
   * Emitted when a user is deleted
   */
  "user:deleted": Type.Object({
    id: Type.String(),
  }),

  /**
   * Emitted when a user signs in
   */
  "user:signedIn": Type.Object({
    id: Type.String(),
    username: Type.String(),
    ipAddress: Type.Optional(Type.String()),
  }),
} as const;

/**
 * UserEvents - Type-safe event emitter for user-related events
 *
 * @example
 * ```typescript
 * const userEvents = new UserEvents();
 *
 * // Listen to events (fully typed!)
 * userEvents.on('user:created', (payload) => {
 *   console.log(`User ${payload.username} created!`);
 * });
 *
 * // Emit events (runtime validated!)
 * userEvents.emit('user:created', {
 *   id: '123',
 *   username: 'john',
 *   email: 'john@example.com',
 *   createdAt: new Date().toISOString(),
 * });
 * ```
 */
export class UserEvents extends TypedEventEmitter<typeof UserEventSchemas> {
  constructor() {
    super(UserEventSchemas);
  }
}

// Export singleton instance for convenience
export const userEvents = new UserEvents();
```

**File location:** `src/events/user-events.ts`

### Post Events Example

```typescript
import { Type } from "@sinclair/typebox";
import { TypedEventEmitter } from "../lib/typed-event-emitter";

/**
 * Post event schemas using TypeBox
 */
export const PostEventSchemas = {
  /**
   * Emitted when a post is published
   */
  "post:published": Type.Object({
    postId: Type.String(),
    authorId: Type.String(),
    title: Type.String(),
    publishedAt: Type.String(),
  }),

  /**
   * Emitted when a post is unpublished
   */
  "post:unpublished": Type.Object({
    postId: Type.String(),
    reason: Type.Optional(Type.String()),
  }),

  /**
   * Emitted when a post receives a comment
   */
  "post:commented": Type.Object({
    postId: Type.String(),
    commentId: Type.String(),
    authorId: Type.String(),
  }),
} as const;

/**
 * PostEvents - Type-safe event emitter for post-related events
 */
export class PostEvents extends TypedEventEmitter<typeof PostEventSchemas> {
  constructor() {
    super(PostEventSchemas);
  }
}

// Export singleton instance
export const postEvents = new PostEvents();
```

**File location:** `src/events/post-events.ts`

## Integration with Store Pattern

**Emit events from Store methods to decouple business logic:**

```typescript
import { db } from "../db";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";
import type { User, NewUser } from "../db/schema";
import { userEvents } from "../events/user-events";

/**
 * UserStore - Repository for user database operations
 */
export class UserStore {
  /**
   * Create new user
   */
  static async create(data: NewUser): Promise<User> {
    const result = await db.insert(users).values(data).returning();
    const user = result[0];

    if (!user) {
      throw new Error("Failed to create user");
    }

    // Emit user:created event
    userEvents.emit("user:created", {
      id: user.id.toString(),
      username: user.username,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    });

    return user;
  }

  /**
   * Delete user by ID
   */
  static async delete(id: number): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    const deleted = result.length > 0;

    if (deleted) {
      // Emit user:deleted event
      userEvents.emit("user:deleted", {
        id: id.toString(),
      });
    }

    return deleted;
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

    // Emit user:signedIn event
    userEvents.emit("user:signedIn", {
      id: user.id.toString(),
      username: user.username,
    });

    return user;
  }
}
```

## Listening to Events

**Set up event listeners in your application:**

```typescript
import { userEvents } from "./events/user-events";
import { postEvents } from "./events/post-events";

// User event listeners
userEvents.on("user:created", (payload) => {
  // ✅ payload is fully typed!
  console.log(`User created: ${payload.username} (${payload.email})`);

  // Send welcome email
  // Update analytics
  // Trigger other side effects
});

userEvents.on("user:deleted", (payload) => {
  console.log(`User deleted: ID ${payload.id}`);

  // Clean up user data
  // Notify administrators
});

userEvents.on("user:signedIn", (payload) => {
  console.log(`User signed in: ${payload.username}`);

  // Log activity
  // Update last login timestamp
});

// Post event listeners
postEvents.on("post:published", (payload) => {
  console.log(`Post published: "${payload.title}" by ${payload.authorId}`);

  // Notify subscribers
  // Index for search
  // Update feed
});

// One-time listener (fires only once)
userEvents.once("user:signedIn", (payload) => {
  console.log(`First sign-in for: ${payload.username}`);
});
```

## TypeBox Schema Guidelines

**Use TypeBox types for schema definition:**

```typescript
import { Type } from "@sinclair/typebox";

// Basic types
Type.String()           // string
Type.Number()           // number
Type.Boolean()          // boolean
Type.Null()             // null

// Optional fields
Type.Optional(Type.String())

// Arrays
Type.Array(Type.String())

// Objects
Type.Object({
  id: Type.String(),
  count: Type.Number(),
})

// Unions
Type.Union([
  Type.String(),
  Type.Number(),
])

// Enums
Type.Union([
  Type.Literal("active"),
  Type.Literal("inactive"),
])
```

**IMPORTANT: Avoid format validators unless needed:**

```typescript
// ❌ Avoid - TypeBox doesn't validate format by default
Type.String({ format: "date-time" })

// ✅ Good - Use plain string for ISO dates
Type.String()  // Store as ISO string: new Date().toISOString()

// ✅ Good - Or validate with custom pattern if needed
Type.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}T" })
```

## Testing Event Emitters

**Create comprehensive tests for type safety and runtime validation:**

```typescript
import { userEvents } from "./events/user-events";
import { postEvents } from "./events/post-events";

/**
 * Test type-safe event system
 */
async function testEvents(): Promise<void> {
  console.log("🧪 Testing Type-Safe Event System\n");

  // ======================
  // Test 1: Basic Listening
  // ======================
  console.log("1️⃣  Setting up event listeners...");

  userEvents.on("user:created", (payload) => {
    // ✅ payload is fully typed!
    console.log(`   ✅ User created: ${payload.username} (${payload.email})`);
  });

  userEvents.on("user:deleted", (payload) => {
    console.log(`   ✅ User deleted: ID ${payload.id}`);
  });

  // ======================
  // Test 2: Valid Emissions
  // ======================
  console.log("\n2️⃣  Emitting valid events...");

  userEvents.emit("user:created", {
    id: "123",
    username: "john_doe",
    email: "john@example.com",
    createdAt: new Date().toISOString(),
  });

  userEvents.emit("user:deleted", {
    id: "123",
  });

  // ======================
  // Test 3: Runtime Validation
  // ======================
  console.log("\n3️⃣  Testing runtime validation...");

  try {
    // @ts-expect-error - Testing runtime validation
    userEvents.emit("user:created", {
      id: "456",
      username: "jane_doe",
      // Missing email field - should fail validation
    });
    console.log("   ❌ Runtime validation should have failed!");
  } catch (error) {
    console.log("   ✅ Runtime validation caught invalid payload:");
    console.log(`      ${error instanceof Error ? error.message : String(error)}`);
  }

  // ======================
  // Test 4: Once Listener
  // ======================
  console.log("\n4️⃣  Testing one-time listener...");

  userEvents.once("user:signedIn", (payload) => {
    console.log(`   ✅ One-time listener triggered for: ${payload.username}`);
  });

  userEvents.emit("user:signedIn", { id: "999", username: "test_user" });
  userEvents.emit("user:signedIn", { id: "999", username: "test_user" });
  console.log("   ✅ Second emission ignored (once listener)");

  console.log("\n🎉 All tests completed!");
}

testEvents().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});
```

## Best Practices

### Event Naming Convention

**Use namespace:action format for event names:**

```typescript
// ✅ Good - Clear namespace and action
"user:created"
"user:updated"
"user:deleted"
"post:published"
"post:commented"

// ❌ Bad - Unclear or inconsistent
"created"
"userUpdate"
"POST_DELETE"
```

### Event Payload Guidelines

**Include all relevant context in payloads:**

```typescript
// ✅ Good - Complete context
{
  id: "123",
  username: "john_doe",
  email: "john@example.com",
  createdAt: new Date().toISOString(),
}

// ❌ Bad - Insufficient context
{
  id: "123",
}
```

**Use ISO strings for dates:**

```typescript
// ✅ Good - ISO string format
createdAt: new Date().toISOString()

// ❌ Bad - Date objects lose type safety
createdAt: new Date()
```

### Singleton vs Multiple Instances

**Export singleton for most use cases:**

```typescript
// ✅ Good - Singleton for global events
export const userEvents = new UserEvents();

// ✅ Also good - Multiple instances for isolated contexts
export class UserEvents extends TypedEventEmitter<typeof UserEventSchemas> {
  constructor() {
    super(UserEventSchemas);
  }
}
// Caller creates their own instance when needed
```

### Error Handling in Listeners

**Handle errors in event listeners:**

```typescript
userEvents.on("user:created", async (payload) => {
  try {
    await sendWelcomeEmail(payload.email);
  } catch (error) {
    // Log error but don't crash the application
    console.error("Failed to send welcome email:", error);
  }
});
```

### Memory Management

**Remove listeners when no longer needed:**

```typescript
const handler = (payload) => {
  console.log("User created:", payload.username);
};

// Add listener
userEvents.on("user:created", handler);

// Remove listener when done
userEvents.off("user:created", handler);

// Or remove all listeners for an event
userEvents.removeAllListeners("user:created");
```

## Benefits

✅ **Type Safety** - Full TypeScript autocomplete and type checking
✅ **Runtime Validation** - TypeBox schemas catch invalid payloads
✅ **Decoupling** - Separate business logic from side effects
✅ **Testability** - Easy to test events and listeners independently
✅ **Maintainability** - Centralized event definitions and schemas
✅ **Scalability** - Add new events and listeners without modifying existing code
