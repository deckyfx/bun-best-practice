# Queue Engine Pattern

**Single runner function processing a queue of payloads sequentially with retry, pause/resume, and shared context.**

## Core Concept

**Pattern**: One runner function + many payloads

```typescript
// One runner function
const runner = async (payload, context) => {
  // Access previous results from context
  const prevResults = context.results;
  return await processPayload(payload, prevResults);
};

// Many payloads
const queue = new QueueEngine(runner);
queue.enqueue({ id: "task-1", data: {...} });
queue.enqueue({ id: "task-2", data: {...} });
queue.run();
```

## When to Use

**Use Queue Engine when:**
- You have one processing function and many similar payloads
- Need sequential execution with shared context
- Want to dynamically add/remove items during execution
- Example: Processing batch of user records, handling task queue, sequential API calls

## Full Template

```typescript
import { QueueEngine } from "./lib/queue-engine";

// Define payload type
interface TaskPayload {
  type: "fetch" | "process" | "save";
  url?: string;
  data?: any;
  target?: string;
}

// Define result type
interface TaskResult {
  type: string;
  data: any;
  timestamp: number;
}

// Create queue with single runner function
const queue = new QueueEngine<TaskPayload, TaskResult>(
  async (payload, context) => {
    // Access previous results
    const results = context.results as TaskResult[];
    const prevResult = results[results.length - 1];

    // Process payload based on type
    switch (payload.type) {
      case "fetch":
        const data = await fetch(payload.url!);
        return { type: "fetch", data, timestamp: Date.now() };

      case "process":
        // Use data from previous task
        const fetchedData = prevResult?.data || {};
        return {
          type: "process",
          data: { ...fetchedData, processed: true },
          timestamp: Date.now(),
        };

      case "save":
        await saveToDatabase(prevResult?.data);
        return { type: "save", data: { saved: true }, timestamp: Date.now() };

      default:
        throw new Error(`Unknown type: ${payload.type}`);
    }
  }
);

// Add payloads to queue
queue.enqueue({
  id: "fetch-user",
  data: { type: "fetch", url: "/api/user/1" },
  maxRetries: 3,
});

queue.enqueue({
  id: "process-user",
  data: { type: "process" },
});

queue.enqueue({
  id: "save-user",
  data: { type: "save", target: "database" },
});

// Listen to events
queue.on("payload:start", ({ id, attempt }) => {
  console.log(`Starting ${id} (attempt ${attempt})`);
});

queue.on("payload:success", ({ id, result }) => {
  console.log(`✅ ${id} completed:`, result);
});

queue.on("payload:failure", ({ id, error, attempt }) => {
  console.error(`❌ ${id} failed (attempt ${attempt}):`, error);
});

// Run queue
const result = await queue.run();
if (result.success) {
  console.log("All tasks completed:", result.results);
} else {
  console.error("Queue failed:", result.error);
}
```

## Accessing Previous Results

**Three ways to access previous results:**

```typescript
const queue = new QueueEngine(async (payload, context) => {
  // 1. Access all results in order
  const allResults = context.results as TaskResult[];
  const firstResult = allResults[0];
  const lastResult = allResults[allResults.length - 1];

  // 2. Access result by payload ID
  const specificResult = context["fetch-user"];

  // 3. Access any custom data stored in context
  const customData = context.myCustomField;

  return processedData;
});
```

## Dynamic Add/Remove

```typescript
// Add during execution
queue.enqueue({ id: "new-task", data: { type: "fetch" } });

// Remove before execution (can't remove already processed)
queue.dequeue("task-2"); // Returns true if removed

// Clear all payloads
queue.clear();

// Get current status
const status = queue.getStatus(); // "idle" | "running" | "paused" | "completed" | "failed"

// Get all results
const results = queue.getResults();

// Get context (including results)
const context = queue.getContext();
```

## Pause/Resume

```typescript
// Pause queue during execution
queue.on("payload:success", ({ id }) => {
  if (id === "critical-task") {
    queue.pause();
    // Do something, then resume
    setTimeout(() => queue.resume(), 1000);
  }
});

// Check status
const status = queue.getStatus(); // "paused"
```

## Retry Configuration

```typescript
queue.enqueue({
  id: "flaky-task",
  data: { type: "fetch", url: "/unstable-api" },
  maxRetries: 5, // Default: 3
  retryDelay: 2000, // Default: 1000ms (with exponential backoff)
  onFailure: (error, attempt) => {
    console.error(`Attempt ${attempt} failed:`, error);
    // Return true to retry, false to skip
    return attempt < 5;
  },
});
```

**Exponential Backoff**: Retry delay doubles with each attempt:
- Attempt 1: fails → wait 1000ms
- Attempt 2: fails → wait 2000ms
- Attempt 3: fails → wait 4000ms

## Queue Events

```typescript
queue.on("payload:start", ({ id, attempt }) => {
  // Payload started executing
});

queue.on("payload:success", ({ id, result }) => {
  // Payload completed successfully
});

queue.on("payload:failure", ({ id, error, attempt }) => {
  // Payload failed (may retry)
});

queue.on("payload:retry", ({ id, attempt, delay }) => {
  // Payload will retry after delay
});

queue.on("queue:complete", ({ context }) => {
  // All payloads completed successfully
});

queue.on("queue:failed", ({ error, context }) => {
  // Queue failed (one payload failed all retries)
});

// Remove listeners
queue.off("payload:success", handler);
```

## Best Practices

### Use Descriptive Payload IDs

```typescript
// ✅ Good - Clear what it does
queue.enqueue({ id: "fetch-user-profile", data: {...} });
queue.enqueue({ id: "validate-email", data: {...} });

// ❌ Bad - Generic and unclear
queue.enqueue({ id: "task1", data: {...} });
queue.enqueue({ id: "step2", data: {...} });
```

### Store Results with Meaningful Keys

```typescript
const queue = new QueueEngine(async (payload, context) => {
  const result = await processPayload(payload);

  // Store in context for later access
  context.lastFetch = result;
  context[`${payload.type}_result`] = result;
  context.totalProcessed = (context.totalProcessed as number || 0) + 1;

  return result;
});
```

### Handle Errors Gracefully

```typescript
queue.enqueue({
  id: "critical-task",
  data: {...},
  onFailure: (error, attempt) => {
    console.error(`Attempt ${attempt} failed:`, error);

    // Notify monitoring system
    notifyError(error);

    // Retry with exponential backoff
    return attempt < 5;
  },
});
```

### Clean Up Event Listeners

```typescript
const handler = ({ id }) => console.log(`Completed: ${id}`);

// Add listener
queue.on("payload:success", handler);

// Remove when done
queue.off("payload:success", handler);
```

## Integration with Store Pattern

```typescript
import { UserStore } from "./stores/user-store";
import { QueueEngine } from "./lib/queue-engine";

interface UserSyncPayload {
  userId: number;
  action: "create" | "update" | "delete";
  data?: any;
}

const syncQueue = new QueueEngine<UserSyncPayload, void>(
  async (payload, context) => {
    switch (payload.action) {
      case "create":
        await UserStore.create(payload.data);
        break;
      case "update":
        await UserStore.update(payload.userId, payload.data);
        break;
      case "delete":
        await UserStore.delete(payload.userId);
        break;
    }
  }
);

// Add sync operations
syncQueue.enqueue({ id: "sync-1", data: { userId: 1, action: "create", data: {...} } });
syncQueue.enqueue({ id: "sync-2", data: { userId: 2, action: "update", data: {...} } });

await syncQueue.run();
```

## Integration with Events

```typescript
import { QueueEngine } from "./lib/queue-engine";
import { userEvents } from "./events/user-events";

const queue = new QueueEngine(async (payload, context) => {
  // Process payload
  const result = await processUser(payload);

  // Emit events based on results
  if (payload.type === "create") {
    userEvents.emit("user:created", {
      id: result.id.toString(),
      username: result.username,
      email: result.email,
      createdAt: result.createdAt.toISOString(),
    });
  }

  return result;
});
```

## Comparison with Chainable Engine

| Feature | Queue Engine | Chainable Engine |
|---------|--------------|------------------|
| **Pattern** | 1 runner + N payloads | N functions + dependencies |
| **Execution Order** | Sequential (queue order) | Dependency-based (DAG) |
| **Dynamic Add/Remove** | ✅ Yes | ⚠️ Before execution only |
| **Result Sharing** | Shared context object | Dependency injection |
| **Caching** | Manual via context | Automatic per function |
| **Parallel Execution** | ❌ No (sequential only) | ✅ Yes (independent functions) |
| **Retry Logic** | ✅ Per payload | ✅ Per function |
| **Pause/Resume** | ✅ Yes | ❌ No |
| **Use Case** | Batch processing, task queues | API chains, data pipelines |

**See also**: @BUN_CHAINABLE.md for dependency-based execution pattern

## File Locations

- **Queue Engine**: `src/lib/queue-engine.ts`
- **Queue Test**: `src/test-queue.ts`
