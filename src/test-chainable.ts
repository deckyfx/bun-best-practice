import { ChainableEngine } from "./lib/chainable-engine";

/**
 * Test Chainable Engine - Different functions with dependency resolution
 * Like Insomnia's request chaining
 */

async function testChainableEngine(): Promise<void> {
  console.log("🧪 Testing Chainable Engine\n");

  // ===================================
  // Test 1: Basic Dependency Chain
  // ===================================
  console.log("1️⃣  Basic dependency chain...");

  const chain1 = new ChainableEngine();

  // Function with no dependencies
  chain1.add("requestA", async () => {
    await sleep(100);
    console.log("   📡 Executing requestA");
    return { data: "from A", timestamp: Date.now() };
  });

  // Function depends on requestA
  chain1.add(
    "requestB",
    async (deps) => {
      await sleep(100);
      console.log("   📡 Executing requestB (depends on A)");
      const dataA = deps.requestA;
      return { data: "from B", previous: dataA };
    },
    ["requestA"]
  );

  // Function depends on both A and B
  chain1.add(
    "requestC",
    async (deps) => {
      await sleep(100);
      console.log("   📡 Executing requestC (depends on A and B)");
      const dataA = deps.requestA;
      const dataB = deps.requestB;
      return { data: "from C", combined: [dataA, dataB] };
    },
    ["requestA", "requestB"]
  );

  // Listen to events
  chain1.on("function:start", ({ id }) => {
    console.log(`   🔄 Starting ${id}`);
  });

  chain1.on("function:success", ({ id, executionTime }) => {
    console.log(`   ✅ ${id} completed in ${executionTime.toFixed(2)}ms`);
  });

  // Run requestC (auto-runs A → B → C)
  const result1 = await chain1.run("requestC");
  if (result1.success) {
    console.log("   ✅ Final result:", result1.data);
  }
  console.log();

  // ===================================
  // Test 2: Insomnia-Style Request Chain
  // ===================================
  console.log("2️⃣  Insomnia-style request chain...");

  const chain2 = new ChainableEngine();

  // Step 1: Get auth token
  chain2.add("getAuthToken", async () => {
    console.log("   🔐 Getting auth token...");
    await sleep(100);
    return { token: "Bearer abc123" };
  });

  // Step 2: Fetch user (needs token)
  chain2.add(
    "fetchUser",
    async (deps) => {
      console.log("   👤 Fetching user...");
      await sleep(100);
      const auth = deps.getAuthToken as { token: string };
      // Simulate using token in header
      return {
        id: 1,
        name: "John Doe",
        authHeader: auth.token,
      };
    },
    ["getAuthToken"]
  );

  // Step 3: Fetch posts (needs token and user ID)
  chain2.add(
    "fetchPosts",
    async (deps) => {
      console.log("   📝 Fetching posts...");
      await sleep(100);
      const user = deps.fetchUser as { id: number; name: string };
      return [
        { id: 1, userId: user.id, title: "Post 1" },
        { id: 2, userId: user.id, title: "Post 2" },
      ];
    },
    ["getAuthToken", "fetchUser"]
  );

  // Step 4: Generate report (needs everything)
  chain2.add(
    "generateReport",
    async (deps) => {
      console.log("   📊 Generating report...");
      await sleep(100);
      const user = deps.fetchUser as { id: number; name: string };
      const posts = deps.fetchPosts as any[];
      return {
        user: user.name,
        postCount: posts.length,
        posts: posts.map((p: any) => p.title),
      };
    },
    ["fetchUser", "fetchPosts"]
  );

  // Run report (auto-resolves: getAuthToken → fetchUser → fetchPosts → generateReport)
  const result2 = await chain2.run("generateReport");
  if (result2.success) {
    console.log("   ✅ Report generated:", result2.data);
  }
  console.log();

  // ===================================
  // Test 3: Result Caching
  // ===================================
  console.log("3️⃣  Testing result caching...");

  const chain3 = new ChainableEngine();

  let executionCount = 0;

  chain3.add("expensiveOperation", async () => {
    executionCount++;
    console.log(`   💰 Expensive operation executed (count: ${executionCount})`);
    await sleep(200);
    return { result: "expensive data" };
  });

  chain3.add(
    "useExpensiveData1",
    async (deps) => {
      return { data: deps.expensiveOperation, user: 1 };
    },
    ["expensiveOperation"]
  );

  chain3.add(
    "useExpensiveData2",
    async (deps) => {
      return { data: deps.expensiveOperation, user: 2 };
    },
    ["expensiveOperation"]
  );

  chain3.on("function:cached", ({ id }) => {
    console.log(`   ⚡ ${id} result loaded from cache`);
  });

  // Run both functions
  await chain3.run("useExpensiveData1");
  await chain3.run("useExpensiveData2"); // Should use cached expensiveOperation

  console.log(`   ✅ Expensive operation only ran ${executionCount} time(s)\n`);

  // ===================================
  // Test 4: Parallel Execution
  // ===================================
  console.log("4️⃣  Testing parallel execution...");

  const chain4 = new ChainableEngine();

  chain4.add("independentTask1", async () => {
    await sleep(100);
    return { task: 1, data: "Task 1 data" };
  });

  chain4.add("independentTask2", async () => {
    await sleep(100);
    return { task: 2, data: "Task 2 data" };
  });

  chain4.add("independentTask3", async () => {
    await sleep(100);
    return { task: 3, data: "Task 3 data" };
  });

  const startTime = performance.now();
  const parallelResults = await chain4.runParallel([
    "independentTask1",
    "independentTask2",
    "independentTask3",
  ]);
  const totalTime = performance.now() - startTime;

  console.log(`   ✅ Ran 3 tasks in parallel in ${totalTime.toFixed(2)}ms`);
  console.log(`   📊 Results:`, Array.from(parallelResults.values()).length, "tasks completed\n");

  // ===================================
  // Test 5: Dependency Graph
  // ===================================
  console.log("5️⃣  Testing dependency graph...");

  const chain5 = new ChainableEngine();

  chain5.add("A", async () => "A");
  chain5.add("B", async () => "B", ["A"]);
  chain5.add("C", async () => "C", ["A"]);
  chain5.add("D", async () => "D", ["B", "C"]);

  const graph = chain5.getDependencyGraph();
  console.log("   📊 Dependency graph:");
  for (const [id, deps] of graph) {
    console.log(`      ${id} → [${deps.join(", ") || "no dependencies"}]`);
  }

  const hasCircular = chain5.hasCircularDependency();
  console.log(`   ${hasCircular ? "❌" : "✅"} Circular dependency check: ${!hasCircular ? "passed" : "failed"}\n`);

  // ===================================
  // Test 6: Retry on Failure
  // ===================================
  console.log("6️⃣  Testing retry on failure...");

  const chain6 = new ChainableEngine();

  let attemptCount = 0;

  chain6.add(
    "flakyRequest",
    async () => {
      attemptCount++;
      console.log(`   🔄 Attempt ${attemptCount}`);
      if (attemptCount < 3) {
        throw new Error("Simulated failure");
      }
      return { success: true, attempts: attemptCount };
    },
    [],
    { maxRetries: 3, retryDelay: 100 }
  );

  chain6.on("function:retry", ({ id, attempt }) => {
    console.log(`   🔁 Retrying ${id} (attempt ${attempt})`);
  });

  const result6 = await chain6.run("flakyRequest");
  if (result6.success) {
    console.log(`   ✅ Succeeded after ${attemptCount} attempts:`, result6.data);
  }
  console.log();

  // ===================================
  // Test 7: Complex Dependency Tree
  // ===================================
  console.log("7️⃣  Testing complex dependency tree...");

  const chain7 = new ChainableEngine();

  chain7.add("config", async () => ({ apiUrl: "https://api.example.com" }));
  chain7.add("auth", async () => ({ token: "abc123" }), ["config"]);
  chain7.add("userProfile", async () => ({ id: 1, name: "John" }), ["auth"]);
  chain7.add("userSettings", async () => ({ theme: "dark" }), ["auth"]);
  chain7.add("userPosts", async () => [{ id: 1 }, { id: 2 }], ["auth", "userProfile"]);
  chain7.add("userComments", async () => [{ id: 1 }], ["auth", "userProfile"]);
  chain7.add(
    "dashboard",
    async (deps) => {
      return {
        profile: deps.userProfile,
        settings: deps.userSettings,
        stats: {
          posts: (deps.userPosts as any[]).length,
          comments: (deps.userComments as any[]).length,
        },
      };
    },
    ["userProfile", "userSettings", "userPosts", "userComments"]
  );

  chain7.on("function:start", ({ id }) => {
    console.log(`   ▶️  ${id}`);
  });

  const result7 = await chain7.run("dashboard");
  if (result7.success) {
    console.log("   ✅ Dashboard loaded:", result7.data);
  }
  console.log();

  console.log("🎉 All chainable tests completed!");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

testChainableEngine().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});
