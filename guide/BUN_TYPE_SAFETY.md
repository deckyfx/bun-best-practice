# TypeScript Type Safety

**TypeScript guidelines and type checking for zero-error code.**

## Core Principles

**When creating a project, add a typecheck runner that executes `tsc`.**

**Must check typechecks after edits.**

**Always yearn for 0 type errors!**

**Avoid using `any` cast and `unknown` cast.**

**When logic is too complex that seems to need casting to `any` or `unknown`, prompt user to discuss it or leave it alone.**

## Package.json Scripts

### Required Script

**Add typecheck script to every project:**

```json
{
  "scripts": {
    "dev": "bun run src/index.ts",
    "typecheck": "tsc --noEmit"
  }
}
```

### Run Type Checking

```bash
# Check types without running code
bun run typecheck

# Should output nothing (zero errors)
```

## Type Safety Rules

### Avoid `any` and `unknown`

**❌ Bad - Defeats type system:**

```typescript
function processData(data: any) {
  return data.value; // No type safety
}

function handleError(error: unknown) {
  console.log(error.message); // TypeScript error!
}
```

**✅ Good - Proper typing:**

```typescript
interface Data {
  value: string;
}

function processData(data: Data): string {
  return data.value; // Type-safe
}

function handleError(error: Error): void {
  console.log(error.message); // Safe
}
```

### Type Assertions

**Use type assertions sparingly and safely:**

```typescript
// ❌ Bad - Unsafe assertion
const value = data as string;

// ✅ Good - Validated assertion
function isString(value: unknown): value is string {
  return typeof value === "string";
}

if (isString(data)) {
  const value: string = data; // Safe
}
```

### Return Types

**Always specify return types for functions:**

```typescript
// ❌ Bad - Inferred return type
function getUser(id: string) {
  return db.findById(id);
}

// ✅ Good - Explicit return type
function getUser(id: string): Promise<User | null> {
  return db.findById(id);
}
```

### Function Parameters

**Be explicit with parameter types:**

```typescript
// ❌ Bad - Missing types
function createUser(name, email, age) {
  // ...
}

// ✅ Good - Explicit types
function createUser(
  name: string,
  email: string,
  age: number
): User {
  // ...
}
```

## Advanced Type Patterns

### Type Guards

**Create type guards for runtime validation:**

```typescript
interface User {
  id: string;
  name: string;
}

interface Admin extends User {
  permissions: string[];
}

function isAdmin(user: User): user is Admin {
  return "permissions" in user;
}

function processUser(user: User): void {
  if (isAdmin(user)) {
    // TypeScript knows user is Admin here
    console.log(user.permissions);
  }
}
```

### Generic Functions

**Use generics for reusable type-safe functions:**

```typescript
function findById<T>(
  collection: T[],
  id: string,
  getId: (item: T) => string
): T | undefined {
  return collection.find(item => getId(item) === id);
}

const user = findById(users, "123", u => u.id); // Type: User | undefined
const post = findById(posts, "456", p => p.id); // Type: Post | undefined
```

### Discriminated Unions

**Use discriminated unions for type-safe state:**

```typescript
type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

function processResult<T>(result: Result<T>): void {
  if (result.success) {
    console.log(result.data); // TypeScript knows data exists
  } else {
    console.error(result.error); // TypeScript knows error exists
  }
}
```

### Utility Types

**Leverage TypeScript utility types:**

```typescript
interface User {
  id: string;
  name: string;
  email: string;
  password: string;
}

// Pick specific fields
type PublicUser = Pick<User, "id" | "name">;

// Omit sensitive fields
type SafeUser = Omit<User, "password">;

// Make all fields optional
type PartialUser = Partial<User>;

// Make all fields required
type RequiredUser = Required<PartialUser>;

// Make all fields readonly
type ImmutableUser = Readonly<User>;
```

## Strict TypeScript Configuration

### tsconfig.json

**Use strict mode for maximum type safety:**

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ESNext"],
    "types": ["bun-types"],

    // Strict mode options
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitReturns": true,
    "forceConsistentCasingInFileNames": true,

    // Additional checks
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,

    // React (if used)
    "jsx": "react-jsx",
    "jsxImportSource": "react"
  }
}
```

## Type-Safe API Patterns

### Request/Response Types

**Define explicit types for API contracts:**

```typescript
// Request types
interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
}

interface UpdateUserRequest {
  name?: string;
  email?: string;
}

// Response types
interface UserResponse {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface ErrorResponse {
  error: string;
  code?: string;
}

// API handler with types
async function createUser(
  req: CreateUserRequest
): Promise<UserResponse | ErrorResponse> {
  // Implementation
}
```

### Type-Safe Database Queries

**Use Drizzle ORM for type-safe queries:**

```typescript
import { db } from "./db";
import { users } from "./schema";
import type { User } from "./schema";

// Type-safe query
const allUsers: User[] = await db.select().from(users);

// Type-safe insert
const newUser: User = await db
  .insert(users)
  .values({ name: "John", email: "john@example.com" })
  .returning();
```

## Common Type Issues

### Index Signatures

**Handle index signatures safely:**

```typescript
// ❌ Bad - Can return undefined
interface Config {
  [key: string]: string;
}

const value = config["key"]; // Type: string (but could be undefined!)

// ✅ Good - Explicit undefined handling
interface Config {
  [key: string]: string | undefined;
}

const value = config["key"]; // Type: string | undefined

if (value !== undefined) {
  // Safe to use value
}
```

### Array Access

**With `noUncheckedIndexedAccess` enabled:**

```typescript
const items = ["a", "b", "c"];

// Type: string | undefined (not just string)
const first = items[0];

// Safe usage
if (first !== undefined) {
  console.log(first.toUpperCase());
}

// Or use optional chaining
console.log(items[0]?.toUpperCase());
```

### JSON Parsing

**Type-safe JSON parsing:**

```typescript
// ❌ Bad - Unsafe type assertion
const data = JSON.parse(jsonString) as User;

// ✅ Good - Validated parsing
function parseUser(json: string): User {
  const data = JSON.parse(json);

  if (
    typeof data.id !== "string" ||
    typeof data.name !== "string" ||
    typeof data.email !== "string"
  ) {
    throw new Error("Invalid user data");
  }

  return data as User;
}
```

## Documentation with TSDoc

**Document all public APIs with TSDoc:**

```typescript
/**
 * Fetches a user by ID from the database
 *
 * @param id - The unique user identifier
 * @returns The user object or null if not found
 * @throws {DatabaseError} If database connection fails
 *
 * @example
 * ```typescript
 * const user = await getUser("123");
 * if (user) {
 *   console.log(user.name);
 * }
 * ```
 */
async function getUser(id: string): Promise<User | null> {
  // Implementation
}
```

## Type Checking Workflow

### Development Workflow

1. Write code with explicit types
2. Run `bun run typecheck` frequently
3. Fix all type errors before committing
4. Use IDE type checking for instant feedback

### Pre-Commit Hook (Optional)

```bash
#!/bin/bash
# .git/hooks/pre-commit

echo "Running type check..."
bun run typecheck

if [ $? -ne 0 ]; then
  echo "Type check failed. Commit aborted."
  exit 1
fi
```

### CI/CD Integration

```yaml
# .github/workflows/ci.yml
- name: Type Check
  run: bun run typecheck
```
