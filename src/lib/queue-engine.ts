/**
 * Queue Engine - Single runner function processing payload queue
 *
 * Features:
 * - One runner function, many payloads
 * - Sequential execution with context sharing
 * - Can refer to previous results via context
 * - Dynamic add/remove during execution
 * - Retry logic with exponential backoff
 * - Failure handlers
 * - Pause/resume capability
 *
 * @example
 * ```typescript
 * // Define single runner function
 * const queue = new QueueEngine(async (payload, context) => {
 *   console.log("Processing:", payload);
 *   // Access previous results from context
 *   const prevResult = context.lastResult;
 *   return await processPayload(payload);
 * });
 *
 * // Add payloads to queue
 * queue.enqueue({ type: "fetch", url: "example.org" });
 * queue.enqueue({ type: "process", data: "..." });
 * queue.enqueue({ type: "save", target: "db" });
 *
 * // Run queue
 * await queue.run();
 * ```
 */

/**
 * Queue context - shared across all executions
 */
export type QueueContext = Record<string, unknown>;

/**
 * Payload in queue
 */
export interface QueuePayload<T = unknown> {
  /**
   * Unique identifier for this payload
   */
  id: string;

  /**
   * Payload data
   */
  data: T;

  /**
   * Optional: Max retry attempts (default: 3)
   */
  maxRetries?: number;

  /**
   * Optional: Retry delay in ms (default: 1000)
   */
  retryDelay?: number;

  /**
   * Optional: Failure handler
   * @returns true to retry, false to skip
   */
  onFailure?: (error: Error, attempt: number) => boolean;
}

/**
 * Runner function type
 */
export type RunnerFunction<TPayload = unknown, TResult = unknown> = (
  payload: TPayload,
  context: QueueContext
) => Promise<TResult>;

/**
 * Queue status
 */
export type QueueStatus = "idle" | "running" | "paused" | "completed" | "failed";

/**
 * Queue events
 */
export interface QueueEvents {
  "payload:start": { id: string; attempt: number };
  "payload:success": { id: string; result: unknown };
  "payload:failure": { id: string; error: Error; attempt: number };
  "payload:retry": { id: string; attempt: number; delay: number };
  "queue:complete": { context: QueueContext };
  "queue:failed": { error: Error; context: QueueContext };
}

/**
 * QueueEngine - Process queue of payloads with single runner function
 *
 * @example
 * ```typescript
 * const queue = new QueueEngine(async (payload, ctx) => {
 *   switch (payload.type) {
 *     case "fetch":
 *       const data = await fetch(payload.url);
 *       return data;
 *     case "process":
 *       // Access previous result from context
 *       const fetchData = ctx.results[0];
 *       return processData(fetchData);
 *     default:
 *       throw new Error("Unknown payload type");
 *   }
 * });
 *
 * queue.enqueue({
 *   id: "fetch-user",
 *   data: { type: "fetch", url: "/api/user" },
 * });
 *
 * queue.enqueue({
 *   id: "process-user",
 *   data: { type: "process" },
 * });
 *
 * const result = await queue.run();
 * ```
 */
export class QueueEngine<TPayload = unknown, TResult = unknown> {
  private runner: RunnerFunction<TPayload, TResult>;
  private payloads: QueuePayload<TPayload>[] = [];
  private context: QueueContext = {
    results: [], // Store all results in order
  };
  private status: QueueStatus = "idle";
  private currentIndex = 0;
  private listeners: Map<keyof QueueEvents, Set<(data: any) => void>> = new Map();

  constructor(runner: RunnerFunction<TPayload, TResult>) {
    this.runner = runner;
  }

  /**
   * Add payload to queue
   */
  enqueue(payload: QueuePayload<TPayload>): this {
    this.payloads.push(payload);
    return this;
  }

  /**
   * Remove payload from queue by ID
   */
  dequeue(id: string): boolean {
    const index = this.payloads.findIndex((p) => p.id === id);
    if (index === -1) return false;

    // Don't remove if already processed
    if (index < this.currentIndex) return false;

    this.payloads.splice(index, 1);
    return true;
  }

  /**
   * Get current queue status
   */
  getStatus(): QueueStatus {
    return this.status;
  }

  /**
   * Get current context (including all results)
   */
  getContext(): Readonly<QueueContext> {
    return { ...this.context };
  }

  /**
   * Get all results
   */
  getResults(): TResult[] {
    return (this.context.results as TResult[]) || [];
  }

  /**
   * Clear all payloads and reset queue
   */
  clear(): void {
    if (this.status === "running") {
      throw new Error("Cannot clear queue while running");
    }
    this.payloads = [];
    this.context = { results: [] };
    this.currentIndex = 0;
    this.status = "idle";
  }

  /**
   * Run the queue
   */
  async run(): Promise<{ success: boolean; results?: TResult[]; error?: Error }> {
    if (this.status === "running") {
      throw new Error("Queue is already running");
    }

    this.status = "running";
    this.currentIndex = 0;
    const results: TResult[] = [];

    try {
      for (let i = this.currentIndex; i < this.payloads.length; i++) {
        // Status can change externally via pause() method
        // @ts-expect-error - TypeScript flow analysis doesn't account for external modifications
        if (this.status === "paused") {
          await this.waitForResume();
        }

        this.currentIndex = i;
        const payload = this.payloads[i];

        if (!payload) {
          throw new Error(`Payload at index ${i} is undefined`);
        }

        const result = await this.executePayload(payload);
        if (result.success && result.data !== undefined) {
          results.push(result.data);
          // Store result in context
          (this.context.results as TResult[]).push(result.data);
          // Also store by payload ID for easy access
          this.context[payload.id] = result.data;
        } else {
          this.status = "failed";
          this.emit("queue:failed", {
            error: result.error || new Error(`Payload ${payload.id} failed`),
            context: this.context,
          });
          return {
            success: false,
            error: result.error,
          };
        }
      }

      this.status = "completed";
      this.emit("queue:complete", { context: this.context });
      return {
        success: true,
        results,
      };
    } catch (error) {
      this.status = "failed";
      const err = error instanceof Error ? error : new Error(String(error));
      this.emit("queue:failed", { error: err, context: this.context });
      return {
        success: false,
        error: err,
      };
    }
  }

  /**
   * Pause queue execution
   */
  pause(): void {
    if (this.status === "running") {
      this.status = "paused";
    }
  }

  /**
   * Resume queue execution
   */
  resume(): void {
    if (this.status === "paused") {
      this.status = "running";
    }
  }

  /**
   * Execute a single payload with retry logic
   */
  private async executePayload(
    payload: QueuePayload<TPayload>
  ): Promise<{ success: boolean; data?: TResult; error?: Error }> {
    const maxRetries = payload.maxRetries ?? 3;
    const retryDelay = payload.retryDelay ?? 1000;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        this.emit("payload:start", { id: payload.id, attempt });

        const result = await this.runner(payload.data, this.context);

        this.emit("payload:success", { id: payload.id, result });

        return { success: true, data: result };
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));

        this.emit("payload:failure", { id: payload.id, error: err, attempt });

        // Check if should retry
        const shouldRetry = payload.onFailure
          ? payload.onFailure(err, attempt)
          : attempt < maxRetries;

        if (shouldRetry && attempt < maxRetries) {
          const delay = retryDelay * Math.pow(2, attempt - 1);
          this.emit("payload:retry", { id: payload.id, attempt: attempt + 1, delay });
          await this.sleep(delay);
          continue;
        }

        return { success: false, error: err };
      }
    }

    return { success: false, error: new Error("Max retries exceeded") };
  }

  /**
   * Wait for queue to resume
   */
  private async waitForResume(): Promise<void> {
    while (this.status === "paused") {
      await this.sleep(100);
    }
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
  on<K extends keyof QueueEvents>(event: K, handler: (data: QueueEvents[K]) => void): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return this;
  }

  /**
   * Remove event listener
   */
  off<K extends keyof QueueEvents>(event: K, handler: (data: QueueEvents[K]) => void): this {
    this.listeners.get(event)?.delete(handler);
    return this;
  }

  /**
   * Emit event
   */
  private emit<K extends keyof QueueEvents>(event: K, data: QueueEvents[K]): void {
    this.listeners.get(event)?.forEach((handler) => handler(data));
  }
}
