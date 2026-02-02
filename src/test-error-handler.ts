import { catchError, catchErrorTyped, catchErrorSync, catchErrorTypedSync } from "./lib/error-handler";
import { ValidationError, NetworkError, ParseError } from "./errors/custom-errors";

/**
 * Test Go-style error handling patterns
 */
async function testErrorHandlers(): Promise<void> {
  console.log("🧪 Testing Go-Style Error Handling\n");

  // ======================
  // Test 1: Simple async error handler
  // ======================
  console.log("1️⃣  Testing catchError (simple async)");

  async function fetchUser(id: string): Promise<{ name: string; id: string }> {
    if (id === "invalid") {
      throw new Error("User not found");
    }
    return { name: "John Doe", id };
  }

  // Success case
  const [error1, user1] = await catchError(fetchUser("123"));
  if (error1) {
    console.log("   ❌ Unexpected error:", error1.message);
  } else {
    console.log("   ✅ Success:", user1.name);
  }

  // Error case
  const [error2, user2] = await catchError(fetchUser("invalid"));
  if (error2) {
    console.log("   ✅ Error caught:", error2.message);
  } else {
    console.log("   ❌ Should have failed but got:", user2);
  }

  // ======================
  // Test 2: Type-safe async error handler
  // ======================
  console.log("\n2️⃣  Testing catchErrorTyped (type-safe async)");

  async function validateAndFetch(id: string): Promise<{ name: string }> {
    if (id.length < 3) {
      ValidationError.throw("ID must be at least 3 characters", "id");
    }
    if (id === "network-fail") {
      NetworkError.throw("Service unavailable", 503);
    }
    if (id === "unexpected") {
      throw new Error("Unexpected error");
    }
    return { name: "Jane Doe" };
  }

  // Validation error case
  const [error3, user3] = await catchErrorTyped(
    validateAndFetch("ab"),
    [ValidationError, NetworkError]
  );
  if (error3) {
    if (error3 instanceof ValidationError) {
      console.log(`   ✅ ValidationError caught: ${error3.message} (field: ${error3.field})`);
    }
  } else {
    console.log("   ❌ Should have failed but got:", user3);
  }

  // Network error case
  const [error4, user4] = await catchErrorTyped(
    validateAndFetch("network-fail"),
    [ValidationError, NetworkError]
  );
  if (error4) {
    if (error4 instanceof NetworkError) {
      console.log(`   ✅ NetworkError caught: ${error4.message} (status: ${error4.statusCode})`);
    }
  } else {
    console.log("   ❌ Should have failed but got:", user4);
  }

  // Success case
  const [error5, user5] = await catchErrorTyped(
    validateAndFetch("valid-id"),
    [ValidationError, NetworkError]
  );
  if (error5) {
    console.log("   ❌ Unexpected error:", error5.message);
  } else {
    console.log("   ✅ Success:", user5.name);
  }

  // Unexpected error (should re-throw)
  console.log("\n3️⃣  Testing unexpected error re-throw");
  try {
    await catchErrorTyped(
      validateAndFetch("unexpected"),
      [ValidationError, NetworkError]
    );
    console.log("   ❌ Should have re-thrown unexpected error");
  } catch (error) {
    console.log("   ✅ Unexpected error re-thrown correctly:", (error as Error).message);
  }

  // ======================
  // Test 4: Simple sync error handler
  // ======================
  console.log("\n4️⃣  Testing catchErrorSync (simple sync)");

  function parseJSON(json: string): unknown {
    return JSON.parse(json);
  }

  // Success case
  const [error6, data1] = catchErrorSync(() => parseJSON('{"name": "test"}'));
  if (error6) {
    console.log("   ❌ Unexpected error:", error6.message);
  } else {
    console.log("   ✅ Success:", data1);
  }

  // Error case
  const [error7, data2] = catchErrorSync(() => parseJSON("invalid json"));
  if (error7) {
    console.log("   ✅ Parse error caught:", error7.message);
  } else {
    console.log("   ❌ Should have failed but got:", data2);
  }

  // ======================
  // Test 5: Type-safe sync error handler
  // ======================
  console.log("\n5️⃣  Testing catchErrorTypedSync (type-safe sync)");

  function parseConfig(config: string): { port: number } {
    if (config.trim() === "") {
      ValidationError.throw("Config cannot be empty");
    }
    const parsed = JSON.parse(config);
    if (typeof parsed.port !== "number") {
      ParseError.throw("Invalid port format", parsed);
    }
    return parsed;
  }

  // Validation error case
  const [error8, config1] = catchErrorTypedSync(
    () => parseConfig(""),
    [ValidationError, ParseError]
  );
  if (error8) {
    if (error8 instanceof ValidationError) {
      console.log("   ✅ ValidationError caught:", error8.message);
    }
  } else {
    console.log("   ❌ Should have failed but got:", config1);
  }

  // Parse error case
  const [error9, config2] = catchErrorTypedSync(
    () => parseConfig('{"port": "invalid"}'),
    [ValidationError, ParseError]
  );
  if (error9) {
    if (error9 instanceof ParseError) {
      console.log("   ✅ ParseError caught:", error9.message);
    }
  } else {
    console.log("   ❌ Should have failed but got:", config2);
  }

  // Success case
  const [error10, config3] = catchErrorTypedSync(
    () => parseConfig('{"port": 3000}'),
    [ValidationError, ParseError]
  );
  if (error10) {
    console.log("   ❌ Unexpected error:", error10.message);
  } else {
    console.log("   ✅ Success:", config3);
  }

  console.log("\n🎉 All error handling tests completed!");
}

testErrorHandlers().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});
