import { envConfig } from "./env-config";
import { MigrationManager } from "./db/migration-manager-v2";

/**
 * Main entry point for the application
 */
async function main(): Promise<void> {
  console.log(`Hello from ${envConfig.APP_NAME}!`);
  console.log(`Environment: ${envConfig.NODE_ENV}\n`);

  // Initialize migrations on startup
  // Development: Auto-migrate
  // Production: Strict mode (terminate if pending)
  await MigrationManager.init({
    autoMigrate: envConfig.NODE_ENV === "development",
    strict: envConfig.NODE_ENV === "production",
  });

  console.log("\n🚀 Application started successfully!");

  // Example: accessing optional config
  const optionalValue = envConfig.OPTIONAL_CONFIG;
  if (optionalValue) {
    console.log(`Optional config: ${optionalValue}`);
  }
}

main().catch((error) => {
  console.error("❌ Application failed to start:", error);
  process.exit(1);
});
