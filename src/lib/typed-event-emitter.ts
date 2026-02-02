import { EventEmitter } from "node:events";
import { type TSchema, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

/**
 * Event handler function type
 */
type EventHandler<TPayload> = (payload: TPayload) => void | Promise<void>;

/**
 * Event schema map type
 */
type EventSchemaMap = Record<string, TSchema>;

/**
 * Extract TypeScript types from TypeBox schemas
 */
type EventTypes<TSchemas extends EventSchemaMap> = {
  [K in keyof TSchemas]: Static<TSchemas[K]>;
};

/**
 * TypedEventEmitter - Type-safe event emitter with runtime validation
 *
 * Features:
 * - Compile-time type safety for event names and payloads
 * - Runtime validation using TypeBox schemas
 * - Full TypeScript autocomplete
 * - Extends Node.js EventEmitter
 *
 * @template TSchemas - Event schema map (TypeBox schemas)
 *
 * @example
 * ```typescript
 * const UserEventSchemas = {
 *   'created': Type.Object({
 *     id: Type.String(),
 *     username: Type.String(),
 *   }),
 *   'deleted': Type.Object({
 *     id: Type.String(),
 *   }),
 * } as const;
 *
 * class UserEvents extends TypedEventEmitter<typeof UserEventSchemas> {
 *   constructor() {
 *     super(UserEventSchemas);
 *   }
 * }
 *
 * const events = new UserEvents();
 * events.on('created', (payload) => {
 *   console.log(payload.username); // ✅ Type-safe!
 * });
 *
 * events.emit('created', { id: '123', username: 'john' }); // ✅ Validated!
 * ```
 */
export class TypedEventEmitter<TSchemas extends EventSchemaMap> {
  private emitter: EventEmitter;
  private schemas: TSchemas;

  constructor(schemas: TSchemas) {
    this.emitter = new EventEmitter();
    this.schemas = schemas;
  }

  /**
   * Register an event listener
   *
   * @param event - Event name (autocompleted from schema)
   * @param handler - Event handler with typed payload
   */
  on<K extends keyof TSchemas & string>(
    event: K,
    handler: EventHandler<EventTypes<TSchemas>[K]>
  ): this {
    this.emitter.on(event, handler as (...args: unknown[]) => void);
    return this;
  }

  /**
   * Register a one-time event listener
   *
   * @param event - Event name (autocompleted from schema)
   * @param handler - Event handler with typed payload
   */
  once<K extends keyof TSchemas & string>(
    event: K,
    handler: EventHandler<EventTypes<TSchemas>[K]>
  ): this {
    this.emitter.once(event, handler as (...args: unknown[]) => void);
    return this;
  }

  /**
   * Remove an event listener
   *
   * @param event - Event name (autocompleted from schema)
   * @param handler - Event handler to remove
   */
  off<K extends keyof TSchemas & string>(
    event: K,
    handler: EventHandler<EventTypes<TSchemas>[K]>
  ): this {
    this.emitter.off(event, handler as (...args: unknown[]) => void);
    return this;
  }

  /**
   * Emit an event with runtime validation
   *
   * @param event - Event name (autocompleted from schema)
   * @param payload - Event payload (type-checked and validated)
   * @throws {Error} If payload doesn't match schema
   */
  emit<K extends keyof TSchemas & string>(
    event: K,
    payload: EventTypes<TSchemas>[K]
  ): boolean {
    // Runtime validation using TypeBox
    const schema = this.schemas[event];
    if (!schema) {
      throw new Error(`Event "${String(event)}" is not registered`);
    }

    // Validate payload against schema
    if (!Value.Check(schema, payload)) {
      const errors = [...Value.Errors(schema, payload)];
      throw new Error(
        `Invalid payload for event "${String(event)}": ${JSON.stringify(errors, null, 2)}`
      );
    }

    // Emit the event
    return this.emitter.emit(event, payload);
  }

  /**
   * Remove all listeners for an event
   *
   * @param event - Event name (autocompleted from schema)
   */
  removeAllListeners<K extends keyof TSchemas & string>(event?: K): this {
    this.emitter.removeAllListeners(event);
    return this;
  }

  /**
   * Get listener count for an event
   *
   * @param event - Event name (autocompleted from schema)
   */
  listenerCount<K extends keyof TSchemas & string>(event: K): number {
    return this.emitter.listenerCount(event);
  }
}
