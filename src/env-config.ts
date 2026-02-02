/**
 * Singleton class for typed environment configuration
 */
class EnvConfig {
  private static instance: EnvConfig;

  private constructor() {
    // Private constructor prevents direct instantiation
  }

  /**
   * Get the singleton instance
   */
  static getInstance(): EnvConfig {
    if (!EnvConfig.instance) {
      EnvConfig.instance = new EnvConfig();
    }
    return EnvConfig.instance;
  }

  /**
   * Application name from environment or default
   */
  get APP_NAME(): string {
    return Bun.env.APP_NAME ?? "bun-best-practice";
  }

  /**
   * Environment mode (development, production, test)
   */
  get NODE_ENV(): string {
    return Bun.env.NODE_ENV ?? "development";
  }

  /**
   * Server port from environment or default 3000
   */
  get SERVER_PORT(): number {
    const port = Bun.env.SERVER_PORT;
    return port ? parseInt(port, 10) : 3000;
  }

  /**
   * Check if running in development mode
   */
  get isDevelopment(): boolean {
    return this.NODE_ENV === "development";
  }

  /**
   * Check if running in production mode
   */
  get isProduction(): boolean {
    return this.NODE_ENV === "production";
  }

  /**
   * Example of a required environment variable
   * Throws error if not set
   */
  get REQUIRED_CONFIG(): string {
    const value = Bun.env.REQUIRED_CONFIG;
    if (!value) {
      throw new Error("REQUIRED_CONFIG is required in environment");
    }
    return value;
  }

  /**
   * Example of an optional environment variable
   */
  get OPTIONAL_CONFIG(): string | undefined {
    return Bun.env.OPTIONAL_CONFIG;
  }
}

// Export singleton instance
export const envConfig = EnvConfig.getInstance();
