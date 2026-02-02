# Chainable Engine Pattern

**Multiple functions with automatic dependency resolution and result caching (like Insomnia's request chaining).**

## Core Concept

**Pattern**: Multiple functions + dependency declarations

```typescript
const chain = new ChainableEngine();

// Add functions with dependencies
chain.add("functionA", async () => {
  return await fetchDataA();
});

chain.add("functionB", async (deps) => {
  const dataA = deps.functionA; // Auto-runs functionA first!
  return await processData(dataA);
}, ["functionA"]); // Declare dependencies

// Run target function (auto-resolves dependencies)
await chain.run("functionB"); // Runs: functionA → functionB
```

## When to Use

**Use Chainable Engine when:**
- You have different functions with dependencies
- Need automatic dependency resolution
- Want result caching to avoid re-execution
- Example: API request chains, complex data pipelines, workflow orchestration

## Full Template (Insomnia-Style Request Chain)

```typescript
import { ChainableEngine } from "./lib/chainable-engine";

const chain = new ChainableEngine();

// Step 1: Get authentication token (no dependencies)
chain.add("getAuthToken", async () => {
  const response = await fetch("/api/auth/token", {
    method: "POST",
    body: JSON.stringify({ username: "user", password: "pass" }),
  });
  const data = await response.json();
  return { token: data.access_token };
});

// Step 2: Fetch user profile (depends on auth token)
chain.add(
  "fetchUserProfile",
  async (deps) => {
    const auth = deps.getAuthToken as { token: string };
    const response = await fetch("/api/user/me", {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    return await response.json();
  },
  ["getAuthToken"] // Declare dependency
);

// Step 3: Fetch user posts (depends on auth token and user ID)
chain.add(
  "fetchUserPosts",
  async (deps) => {
    const auth = deps.getAuthToken as { token: string };
    const user = deps.fetchUserProfile as { id: number };
    const response = await fetch(`/api/posts?userId=${user.id}`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    return await response.json();
  },
  ["getAuthToken", "fetchUserProfile"] // Multiple dependencies
);

// Step 4: Generate report (depends on profile and posts)
chain.add(
  "generateReport",
  async (deps) => {
    const user = deps.fetchUserProfile as { id: number; name: string };
    const posts = deps.fetchUserPosts as any[];
    return {
      userName: user.name,
      totalPosts: posts.length,
      latestPost: posts[0],
    };
  },
  ["fetchUserProfile", "fetchUserPosts"]
);

// Listen to events
chain.on("function:start", ({ id }) => {
  console.log(`🔄 Starting ${id}`);
});

chain.on("function:success", ({ id, executionTime }) => {
  console.log(`✅ ${id} completed in ${executionTime.toFixed(2)}ms`);
});

chain.on("function:cached", ({ id }) => {
  console.log(`⚡ ${id} loaded from cache`);
});

// Run target function (auto-resolves all dependencies)
// Execution order: getAuthToken → fetchUserProfile → fetchUserPosts → generateReport
const result = await chain.run("generateReport");

if (result.success) {
  console.log("Report:", result.data);
} else {
  console.error("Failed:", result.error);
}
```

## Dependency Resolution

**Automatic execution order based on dependency graph (topological sort):**

```typescript
const chain = new ChainableEngine();

chain.add("A", async () => "A");
chain.add("B", async () => "B", ["A"]);
chain.add("C", async () => "C", ["A"]);
chain.add("D", async () => "D", ["B", "C"]);

// Running D auto-resolves to: A → B → C → D
await chain.run("D");

// Get dependency graph
const graph = chain.getDependencyGraph();
// Map { "A" => [], "B" => ["A"], "C" => ["A"], "D" => ["B", "C"] }

// Check for circular dependencies
const hasCircular = chain.hasCircularDependency(); // false
```

## Result Caching

**Results are cached by default to avoid re-execution:**

```typescript
const chain = new ChainableEngine();

chain.add("expensiveOperation", async () => {
  console.log("Running expensive operation...");
  await sleep(5000);
  return { data: "expensive result" };
});

chain.add("useData1", async (deps) => {
  return { result: deps.expensiveOperation, user: 1 };
}, ["expensiveOperation"]);

chain.add("useData2", async (deps) => {
  return { result: deps.expensiveOperation, user: 2 };
}, ["expensiveOperation"]);

// First run executes expensiveOperation
await chain.run("useData1");

// Second run uses cached result (no re-execution)
await chain.run("useData2"); // ⚡ Fast!

// Clear cache if needed
chain.clearCache();

// Or disable caching per function
chain.add("getCurrentTime", async () => Date.now(), [], { cache: false });
```

## Parallel Execution

**Run independent functions in parallel (no dependencies between them):**

```typescript
const chain = new ChainableEngine();

chain.add("task1", async () => {
  await sleep(1000);
  return "Task 1 result";
});

chain.add("task2", async () => {
  await sleep(1000);
  return "Task 2 result";
});

chain.add("task3", async () => {
  await sleep(1000);
  return "Task 3 result";
});

// Run all three in parallel (no dependencies between them)
const results = await chain.runParallel(["task1", "task2", "task3"]);
// Completes in ~1000ms instead of ~3000ms

for (const [id, result] of results) {
  console.log(`${id}:`, result.data);
}
```

## Retry Configuration

```typescript
chain.add(
  "unstableRequest",
  async () => {
    const response = await fetch("/unstable-api");
    return await response.json();
  },
  [], // No dependencies
  {
    maxRetries: 5, // Default: 3
    retryDelay: 2000, // Default: 1000ms
    cache: false, // Default: true
  }
);

chain.on("function:retry", ({ id, attempt, delay }) => {
  console.log(`Retrying ${id} (attempt ${attempt}) after ${delay}ms`);
});
```

**Exponential Backoff**: Retry delay doubles with each attempt:
- Attempt 1: fails → wait 1000ms
- Attempt 2: fails → wait 2000ms
- Attempt 3: fails → wait 4000ms

## Chainable Events

```typescript
chain.on("function:start", ({ id, attempt }) => {
  // Function started executing
});

chain.on("function:success", ({ id, result, executionTime }) => {
  // Function completed successfully
});

chain.on("function:failure", ({ id, error, attempt }) => {
  // Function failed (may retry)
});

chain.on("function:retry", ({ id, attempt, delay }) => {
  // Function will retry after delay
});

chain.on("function:cached", ({ id, result }) => {
  // Function result loaded from cache
});

chain.on("chain:complete", ({ results }) => {
  // All functions completed successfully
});

chain.on("chain:failed", ({ error }) => {
  // Chain failed
});

// Remove listeners
chain.off("function:start", handler);
```

## Managing Functions

```typescript
// Add function
chain.add("myFunction", async () => "result");

// Add with options
chain.add("myFunction", async () => "result", [], {
  maxRetries: 5,
  retryDelay: 2000,
  cache: false,
});

// Remove function
chain.remove("myFunction"); // Returns true if removed

// Clear all functions
chain.clear();

// Clear cache only (keep functions)
chain.clearCache();
```

## Best Practices

### Name Functions Clearly

```typescript
// ✅ Good - Describes what it does
chain.add("fetchUserProfile", ...);
chain.add("validateUserPermissions", ...);
chain.add("calculateOrderTotal", ...);

// ❌ Bad - Generic and unclear
chain.add("request1", ...);
chain.add("doStuff", ...);
chain.add("handler", ...);
```

### Type Dependency Results

```typescript
chain.add("fetchUser", async (deps) => {
  // Type the dependency result
  const auth = deps.getAuthToken as { token: string };

  // Now TypeScript knows auth.token is a string
  return await fetch("/api/user", {
    headers: { Authorization: `Bearer ${auth.token}` },
  });
}, ["getAuthToken"]);
```

### Use Caching Wisely

```typescript
// ✅ Good - Cache expensive operations
chain.add("fetchAllUsers", async () => {
  return await db.users.findMany();
}, [], { cache: true });

// ✅ Good - Cache API calls with stable data
chain.add("getAppConfig", async () => {
  return await fetch("/api/config").then(r => r.json());
}, [], { cache: true });

// ⚠️ Consider - Don't cache time-sensitive data
chain.add("getCurrentTime", async () => {
  return Date.now();
}, [], { cache: false });

// ⚠️ Consider - Don't cache user-specific data that might change
chain.add("getCurrentUser", async () => {
  return await getCurrentUserSession();
}, [], { cache: false });
```

### Visualize Dependencies

```typescript
const graph = chain.getDependencyGraph();
console.log("Dependency Graph:");
for (const [id, deps] of graph) {
  console.log(`${id} → [${deps.join(", ")}]`);
}

// Check for issues
if (chain.hasCircularDependency()) {
  console.error("⚠️ Circular dependency detected!");
}
```

### Handle Complex Dependencies

```typescript
const chain = new ChainableEngine();

// Multiple independent root functions
chain.add("config", async () => ({ apiUrl: "https://api.example.com" }));
chain.add("secrets", async () => ({ apiKey: process.env.API_KEY }));

// Functions that depend on roots
chain.add("auth", async (deps) => {
  const cfg = deps.config as { apiUrl: string };
  const sec = deps.secrets as { apiKey: string };
  return { token: await getAuthToken(cfg.apiUrl, sec.apiKey) };
}, ["config", "secrets"]);

// Functions that depend on auth
chain.add("userProfile", async (deps) => {
  const auth = deps.auth as { token: string };
  return await fetchProfile(auth.token);
}, ["auth"]);

chain.add("userSettings", async (deps) => {
  const auth = deps.auth as { token: string };
  return await fetchSettings(auth.token);
}, ["auth"]);

// Final function depends on everything
chain.add("dashboard", async (deps) => {
  return {
    profile: deps.userProfile,
    settings: deps.userSettings,
  };
}, ["userProfile", "userSettings"]);

// Running dashboard auto-resolves all dependencies in correct order
await chain.run("dashboard");
```

## Integration with Events

```typescript
import { ChainableEngine } from "./lib/chainable-engine";
import { userEvents } from "./events/user-events";

const chain = new ChainableEngine();

chain.add("createUser", async (deps) => {
  const userData = deps.validateInput as any;
  return await createUserInDB(userData);
}, ["validateInput"]);

chain.on("function:success", ({ id, result }) => {
  // Emit events based on chain progress
  if (id === "createUser") {
    userEvents.emit("user:created", result as any);
  }
});

await chain.run("createUser");
```

## Comparison with Queue Engine

| Feature | Chainable Engine | Queue Engine |
|---------|------------------|--------------|
| **Pattern** | N functions + dependencies | 1 runner + N payloads |
| **Execution Order** | Dependency-based (DAG) | Sequential (queue order) |
| **Dynamic Add/Remove** | ⚠️ Before execution only | ✅ Yes (during execution) |
| **Result Sharing** | Dependency injection | Shared context object |
| **Caching** | Automatic per function | Manual via context |
| **Parallel Execution** | ✅ Yes (independent functions) | ❌ No (sequential only) |
| **Retry Logic** | ✅ Per function | ✅ Per payload |
| **Pause/Resume** | ❌ No | ✅ Yes |
| **Use Case** | API chains, data pipelines | Batch processing, task queues |

**See also**: @BUN_QUEUE.md for sequential payload processing pattern

## Advanced Use Cases

### Multi-Stage Data Pipeline

```typescript
const pipeline = new ChainableEngine();

// Stage 1: Data acquisition
pipeline.add("fetchRawData", async () => {
  return await fetch("/api/raw-data").then(r => r.json());
});

// Stage 2: Data transformation
pipeline.add("transformData", async (deps) => {
  const raw = deps.fetchRawData as any[];
  return raw.map(item => ({ ...item, processed: true }));
}, ["fetchRawData"]);

// Stage 3: Data enrichment
pipeline.add("enrichData", async (deps) => {
  const transformed = deps.transformData as any[];
  return await Promise.all(
    transformed.map(item => enrichWithMetadata(item))
  );
}, ["transformData"]);

// Stage 4: Data validation
pipeline.add("validateData", async (deps) => {
  const enriched = deps.enrichData as any[];
  return enriched.filter(item => isValid(item));
}, ["enrichData"]);

// Stage 5: Save to database
pipeline.add("saveData", async (deps) => {
  const validated = deps.validateData as any[];
  return await db.bulkInsert(validated);
}, ["validateData"]);

// Run entire pipeline
const result = await pipeline.run("saveData");
```

### Conditional Execution

```typescript
const chain = new ChainableEngine();

chain.add("checkCache", async () => {
  const cached = await redis.get("user-data");
  return { cached, hasCache: !!cached };
});

chain.add("fetchFromAPI", async (deps) => {
  const cache = deps.checkCache as { hasCache: boolean; cached: any };

  // Skip if cached (though function still runs, you control logic)
  if (cache.hasCache) {
    return cache.cached;
  }

  return await fetch("/api/users").then(r => r.json());
}, ["checkCache"]);

await chain.run("fetchFromAPI");
```

## File Locations

- **Chainable Engine**: `src/lib/chainable-engine.ts`
- **Chainable Test**: `src/test-chainable.ts`
