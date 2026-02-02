import { MigrationManager } from "./db/migration-manager-v2";

/**
 * Test strict mode - should terminate if pending migrations exist
 */
async function testStrictMode(): Promise<void> {
  console.log("🧪 Testing strict mode...\n");

  // This should detect pending migration and terminate
  await MigrationManager.init({ strict: true });

  console.log("✅ This should not print if there are pending migrations!");
}

testStrictMode().catch((error) => {
  console.error("Error:", error);
});
