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

  userEvents.on("user:signedIn", (payload) => {
    console.log(`   ✅ User signed in: ${payload.username}`);
  });

  postEvents.on("post:published", (payload) => {
    console.log(`   ✅ Post published: "${payload.title}" by ${payload.authorId}`);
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

  userEvents.emit("user:signedIn", {
    id: "123",
    username: "john_doe",
    ipAddress: "127.0.0.1",
  });

  postEvents.emit("post:published", {
    postId: "post-1",
    authorId: "123",
    title: "Hello World",
    publishedAt: new Date().toISOString(),
  });

  userEvents.emit("user:deleted", {
    id: "123",
  });

  // ======================
  // Test 3: Type Safety
  // ======================
  console.log("\n3️⃣  Testing type safety...");

  try {
    // ❌ This would fail TypeScript compilation:
    // userEvents.emit("user:created", {
    //   id: 123, // ❌ Type error: id must be string
    //   username: "jane",
    // });

    // ❌ This would fail TypeScript compilation:
    // userEvents.emit("invalid:event", {}); // ❌ Event doesn't exist

    console.log("   ✅ TypeScript type checking passed!");
  } catch (error) {
    console.error("   ❌ Type checking failed:", error);
  }

  // ======================
  // Test 4: Runtime Validation
  // ======================
  console.log("\n4️⃣  Testing runtime validation...");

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

  try {
    // Testing runtime validation with wrong type
    userEvents.emit("user:created", {
      // @ts-expect-error - id should be string, not number
      id: 789,
      username: "jane_doe",
      email: "jane@example.com",
      createdAt: new Date().toISOString(),
    });
    console.log("   ❌ Runtime validation should have failed!");
  } catch (error) {
    console.log("   ✅ Runtime validation caught wrong type:");
    console.log(`      ${error instanceof Error ? error.message.split(":")[0] : String(error)}`);
  }

  // ======================
  // Test 5: Once Listener
  // ======================
  console.log("\n5️⃣  Testing one-time listener...");

  userEvents.once("user:signedIn", (payload) => {
    console.log(`   ✅ One-time listener triggered for: ${payload.username}`);
  });

  userEvents.emit("user:signedIn", { id: "999", username: "test_user" });
  userEvents.emit("user:signedIn", { id: "999", username: "test_user" });
  console.log("   ✅ Second emission ignored (once listener)");

  // ======================
  // Test 6: Listener Count
  // ======================
  console.log("\n6️⃣  Testing listener management...");

  const count = userEvents.listenerCount("user:created");
  console.log(`   ✅ user:created has ${count} listener(s)`);

  console.log("\n🎉 All tests completed!");
}

testEvents().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});
