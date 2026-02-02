/**
 * Chainable Engine - Execute functions with automatic dependency resolution
 *
 * Features:
 * - Multiple different functions in chain
 * - Declare dependencies between functions
 * - Automatic execution order (topological sort)
 * - Result caching to avoid re-execution
 * - Access previous results via dependency injection
 * - Like Insomnia's request chaining
 *
 * @example
 * ```typescript
 * const chain = new ChainableEngine();
 *
 * // Add functions with dependencies
 * chain.add("requestA", async () => {
 *   return await fetch("example.org");
 * });
 *
 * chain.add("requestB", async (deps) => {
 *   const dataA = deps.requestA; // Auto-runs requestA first!
 *   return await fetch("api-b", { body: dataA });
 * }, ["requestA"]);
 *
 * chain.add("requestC", async (deps) => {
 *   const dataA = deps.requestA;
 *   const dataB = deps.requestB;
 *   return combineData(dataA, dataB);
 * }, ["requestA", "requestB"]);
 *
 * // Run specific function (auto-resolves dependencies)
 * await chain.run("requestC"); // Runs: requestA → requestB → requestC
 * ```
 */

/**
 * Function in chain
 */
export interface ChainableFunction<TDeps = any, TResult = unknown> {
  /**
   * Unique function identifier
   */
  id: string;

  /**
   * Function to execute
   * @param deps - Results from dependency functions (by ID)
   */
  execute: (deps: TDeps) => Promise<TResult>;

  /**
   * Optional: Function dependencies (IDs)
   * These functions will execute before this one
   */
  dependencies?: string[];

  /**
   * Optional: Max retry attempts (default: 3)
   */
  maxRetries?: number;

  /**
   * Optional: Retry delay in ms (default: 1000)
   */
  retryDelay?: number;

  /**
   * Optional: Cache result to avoid re-execution
   */
  cache?: boolean;
}

/**
 * Execution result
 */
export interface ExecutionResult<T = unknown> {
  id: string;
  success: boolean;
  data?: T;
  error?: Error;
  executionTime: number;
}

/**
 * Chainable events
 */
export interface ChainableEvents {
  "function:start": { id: string; attempt: number };
  "function:success": { id: string; result: unknown; executionTime: number };
  "function:failure": { id: string; error: Error; attempt: number };
  "function:retry": { id: string; attempt: number; delay: number };
  "function:cached": { id: string; result: unknown };
  "chain:complete": { results: Map<string, unknown> };
  "chain:failed": { error: Error };
}

/**
 * ChainableEngine - Execute functions with dependency resolution
 *
 * @example
 * ```typescript
 * const chain = new ChainableEngine();
 *
 * chain.add("fetchUser", async () => {
 *   return await fetch("/api/user/1").then(r => r.json());
 * });
 *
 * chain.add("fetchPosts", async (deps) => {
 *   const user = deps.fetchUser;
 *   return await fetch(`/api/posts?userId=${user.id}`).then(r => r.json());
 * }, ["fetchUser"]);
 *
 * chain.add("generateReport", async (deps) => {
 *   const user = deps.fetchUser;
 *   const posts = deps.fetchPosts;
 *   return { user, posts, count: posts.length };
 * }, ["fetchUser", "fetchPosts"]);
 *
 * // Run target function (auto-resolves all dependencies)
 * const result = await chain.run("generateReport");
 * ```
 */
export class ChainableEngine {
  private functions: Map<string, ChainableFunction> = new Map();
  private cache: Map<string, unknown> = new Map();
  private listeners: Map<keyof ChainableEvents, Set<(data: any) => void>> = new Map();

  /**
   * Add function to chain
   */
  add<TDeps = any, TResult = unknown>(
    id: string,
    execute: (deps: TDeps) => Promise<TResult>,
    dependencies: string[] = [],
    options: {
      maxRetries?: number;
      retryDelay?: number;
      cache?: boolean;
    } = {}
  ): this {
    this.functions.set(id, {
      id,
      execute: execute as (deps: any) => Promise<unknown>,
      dependencies,
      maxRetries: options.maxRetries ?? 3,
      retryDelay: options.retryDelay ?? 1000,
      cache: options.cache ?? true,
    });
    return this;
  }

  /**
   * Remove function from chain
   */
  remove(id: string): boolean {
    const removed = this.functions.delete(id);
    if (removed) {
      this.cache.delete(id);
    }
    return removed;
  }

  /**
   * Clear all functions and cache
   */
  clear(): void {
    this.functions.clear();
    this.cache.clear();
  }

  /**
   * Clear cache only
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Run specific function with dependency resolution
   */
  async run<T = unknown>(targetId: string): Promise<ExecutionResult<T>> {
    const func = this.functions.get(targetId);
    if (!func) {
      return {
        id: targetId,
        success: false,
        error: new Error(`Function "${targetId}" not found`),
        executionTime: 0,
      };
    }

    try {
      // Resolve execution order
      const executionOrder = this.resolveExecutionOrder(targetId);

      // Execute in order
      const results = new Map<string, unknown>();

      for (const id of executionOrder) {
        const fn = this.functions.get(id)!;

        // Check cache first
        if (fn.cache && this.cache.has(id)) {
          const cachedResult = this.cache.get(id);
          results.set(id, cachedResult);
          this.emit("function:cached", { id, result: cachedResult });
          continue;
        }

        // Collect dependency results
        const deps: Record<string, unknown> = {};
        for (const depId of fn.dependencies || []) {
          deps[depId] = results.get(depId);
        }

        // Execute function
        const result = await this.executeFunction(fn, deps);

        if (!result.success) {
          this.emit("chain:failed", { error: result.error! });
          return result as ExecutionResult<T>;
        }

        results.set(id, result.data);

        // Cache result if enabled
        if (fn.cache) {
          this.cache.set(id, result.data);
        }
      }

      this.emit("chain:complete", { results });

      return {
        id: targetId,
        success: true,
        data: results.get(targetId) as T,
        executionTime: 0, // TODO: track total time
      };
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.emit("chain:failed", { error: err });
      return {
        id: targetId,
        success: false,
        error: err,
        executionTime: 0,
      };
    }
  }

  /**
   * Run multiple functions in parallel (if no dependencies between them)
   */
  async runParallel<T = unknown>(targetIds: string[]): Promise<Map<string, ExecutionResult<T>>> {
    const results = new Map<string, ExecutionResult<T>>();

    await Promise.all(
      targetIds.map(async (id) => {
        const result = await this.run<T>(id);
        results.set(id, result);
      })
    );

    return results;
  }

  /**
   * Resolve execution order using topological sort
   */
  private resolveExecutionOrder(targetId: string): string[] {
    const visited = new Set<string>();
    const order: string[] = [];

    const visit = (id: string) => {
      if (visited.has(id)) return;

      const func = this.functions.get(id);
      if (!func) {
        throw new Error(`Function "${id}" not found`);
      }

      // Visit dependencies first
      for (const depId of func.dependencies || []) {
        visit(depId);
      }

      visited.add(id);
      order.push(id);
    };

    visit(targetId);

    return order;
  }

  /**
   * Execute a single function with retry logic
   */
  private async executeFunction(
    func: ChainableFunction,
    deps: Record<string, unknown>
  ): Promise<ExecutionResult> {
    const maxRetries = func.maxRetries ?? 3;
    const retryDelay = func.retryDelay ?? 1000;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const startTime = performance.now();

      try {
        this.emit("function:start", { id: func.id, attempt });

        const result = await func.execute(deps);
        const executionTime = performance.now() - startTime;

        this.emit("function:success", { id: func.id, result, executionTime });

        return {
          id: func.id,
          success: true,
          data: result,
          executionTime,
        };
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        const executionTime = performance.now() - startTime;

        this.emit("function:failure", { id: func.id, error: err, attempt });

        if (attempt < maxRetries) {
          const delay = retryDelay * Math.pow(2, attempt - 1);
          this.emit("function:retry", { id: func.id, attempt: attempt + 1, delay });
          await this.sleep(delay);
          continue;
        }

        return {
          id: func.id,
          success: false,
          error: err,
          executionTime,
        };
      }
    }

    return {
      id: func.id,
      success: false,
      error: new Error("Max retries exceeded"),
      executionTime: 0,
    };
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Event listener
   */
  on<K extends keyof ChainableEvents>(
    event: K,
    handler: (data: ChainableEvents[K]) => void
  ): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return this;
  }

  /**
   * Remove event listener
   */
  off<K extends keyof ChainableEvents>(
    event: K,
    handler: (data: ChainableEvents[K]) => void
  ): this {
    this.listeners.get(event)?.delete(handler);
    return this;
  }

  /**
   * Emit event
   */
  private emit<K extends keyof ChainableEvents>(event: K, data: ChainableEvents[K]): void {
    this.listeners.get(event)?.forEach((handler) => handler(data));
  }

  /**
   * Get dependency graph for visualization
   */
  getDependencyGraph(): Map<string, string[]> {
    const graph = new Map<string, string[]>();
    for (const [id, func] of this.functions) {
      graph.set(id, func.dependencies || []);
    }
    return graph;
  }

  /**
   * Check if there are circular dependencies
   */
  hasCircularDependency(): boolean {
    try {
      for (const id of this.functions.keys()) {
        this.resolveExecutionOrder(id);
      }
      return false;
    } catch {
      return true;
    }
  }
}
