import { QueueEngine } from "./lib/queue-engine";

/**
 * Test Queue Engine - Single runner function with payload queue
 */

interface TaskPayload {
  type: "fetch" | "process" | "save";
  url?: string;
  data?: any;
  target?: string;
}

interface TaskResult {
  type: string;
  data: any;
  timestamp: number;
}

async function testQueueEngine(): Promise<void> {
  console.log("🧪 Testing Queue Engine\n");

  // ===================================
  // Test 1: Basic Queue with Context
  // ===================================
  console.log("1️⃣  Basic queue with shared context...");

  const queue = new QueueEngine<TaskPayload, TaskResult>(
    async (payload, context) => {
      console.log(`   Processing: ${payload.type}`);

      // Access previous results from context
      const results = context.results as TaskResult[];
      const prevResult = results[results.length - 1];

      switch (payload.type) {
        case "fetch":
          await sleep(100); // Simulate network
          return {
            type: "fetch",
            data: { id: 1, name: "John Doe" },
            timestamp: Date.now(),
          };

        case "process":
          await sleep(50); // Simulate processing
          // Use data from previous fetch
          const fetchedData = prevResult?.data || {};
          return {
            type: "process",
            data: { ...fetchedData, processed: true },
            timestamp: Date.now(),
          };

        case "save":
          await sleep(50); // Simulate save
          return {
            type: "save",
            data: { saved: true, target: payload.target },
            timestamp: Date.now(),
          };

        default:
          throw new Error(`Unknown task type: ${payload.type}`);
      }
    }
  );

  // Add payloads
  queue.enqueue({
    id: "fetch-user",
    data: { type: "fetch", url: "/api/user/1" },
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
    console.log(`   🔄 Starting ${id} (attempt ${attempt})`);
  });

  queue.on("payload:success", ({ id, result }) => {
    console.log(`   ✅ ${id} completed:`, result);
  });

  // Run queue
  const result = await queue.run();

  if (result.success) {
    console.log(`   ✅ Queue completed! Total results: ${result.results?.length}\n`);
  } else {
    console.log(`   ❌ Queue failed:`, result.error?.message, "\n");
  }

  // ===================================
  // Test 2: Retry Logic
  // ===================================
  console.log("2️⃣  Testing retry logic...");

  let attemptCount = 0;
  const retryQueue = new QueueEngine<{ shouldFail: boolean }, string>(
    async (payload) => {
      attemptCount++;
      if (payload.shouldFail && attemptCount < 3) {
        throw new Error("Simulated failure");
      }
      return "Success!";
    }
  );

  retryQueue.enqueue({
    id: "flaky-task",
    data: { shouldFail: true },
    maxRetries: 3,
    retryDelay: 100,
  });

  retryQueue.on("payload:retry", ({ id, attempt, delay }) => {
    console.log(`   🔁 Retrying ${id} (attempt ${attempt}) in ${delay}ms`);
  });

  retryQueue.on("payload:success", ({ id }) => {
    console.log(`   ✅ ${id} succeeded after ${attemptCount} attempts`);
  });

  await retryQueue.run();
  console.log();

  // ===================================
  // Test 3: Dynamic Add/Remove
  // ===================================
  console.log("3️⃣  Testing dynamic add/remove...");

  const dynamicQueue = new QueueEngine<{ name: string }, string>(
    async (payload) => {
      return `Processed: ${payload.name}`;
    }
  );

  dynamicQueue.enqueue({ id: "task-1", data: { name: "Task 1" } });
  dynamicQueue.enqueue({ id: "task-2", data: { name: "Task 2" } });
  dynamicQueue.enqueue({ id: "task-3", data: { name: "Task 3" } });

  // Remove task-2 before running
  const removed = dynamicQueue.dequeue("task-2");
  console.log(`   ${removed ? "✅" : "❌"} Removed task-2`);

  const dynamicResult = await dynamicQueue.run();
  console.log(`   ✅ Completed ${dynamicResult.results?.length} tasks (task-2 was skipped)\n`);

  // ===================================
  // Test 4: Accessing Results by ID
  // ===================================
  console.log("4️⃣  Testing access results by ID...");

  const idQueue = new QueueEngine<any, any>(async (payload, context) => {
    if (payload.type === "step1") {
      return { step: 1, value: 42 };
    } else if (payload.type === "step2") {
      // Access step1 result by ID
      const step1Result = context["step1-task"];
      console.log(`   📊 Step1 result:`, step1Result);
      return { step: 2, value: (step1Result as any).value * 2 };
    }
    return {};
  });

  idQueue.enqueue({ id: "step1-task", data: { type: "step1" } });
  idQueue.enqueue({ id: "step2-task", data: { type: "step2" } });

  const idResult = await idQueue.run();
  console.log(`   ✅ Final result:`, idResult.results![1]);
  console.log();

  // ===================================
  // Test 5: Pause/Resume
  // ===================================
  console.log("5️⃣  Testing pause/resume...");

  const pauseQueue = new QueueEngine<{ id: number }, string>(async (payload) => {
    await sleep(100);
    return `Task ${payload.id} completed`;
  });

  pauseQueue.enqueue({ id: "task-1", data: { id: 1 } });
  pauseQueue.enqueue({ id: "task-2", data: { id: 2 } });
  pauseQueue.enqueue({ id: "task-3", data: { id: 3 } });

  // Pause after first task
  pauseQueue.on("payload:success", ({ id }) => {
    if (id === "task-1") {
      console.log(`   ⏸️  Pausing after ${id}...`);
      pauseQueue.pause();
      // Resume after 300ms
      setTimeout(() => {
        console.log(`   ▶️  Resuming...`);
        pauseQueue.resume();
      }, 300);
    }
  });

  await pauseQueue.run();
  console.log(`   ✅ Pause/resume completed\n`);

  console.log("🎉 All queue tests completed!");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

testQueueEngine().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});
