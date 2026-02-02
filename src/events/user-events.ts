import { Type } from "@sinclair/typebox";
import { TypedEventEmitter } from "../lib/typed-event-emitter";

/**
 * User event schemas using TypeBox
 */
export const UserEventSchemas = {
  /**
   * Emitted when a new user is created
   */
  "user:created": Type.Object({
    id: Type.String(),
    username: Type.String(),
    email: Type.String(),
    createdAt: Type.String(),
  }),

  /**
   * Emitted when a user is updated
   */
  "user:updated": Type.Object({
    id: Type.String(),
    changes: Type.Array(Type.String()),
  }),

  /**
   * Emitted when a user is deleted
   */
  "user:deleted": Type.Object({
    id: Type.String(),
  }),

  /**
   * Emitted when a user signs in
   */
  "user:signedIn": Type.Object({
    id: Type.String(),
    username: Type.String(),
    ipAddress: Type.Optional(Type.String()),
  }),
} as const;

/**
 * UserEvents - Type-safe event emitter for user-related events
 *
 * @example
 * ```typescript
 * const userEvents = new UserEvents();
 *
 * // Listen to events (fully typed!)
 * userEvents.on('user:created', (payload) => {
 *   console.log(`User ${payload.username} created!`);
 * });
 *
 * // Emit events (runtime validated!)
 * userEvents.emit('user:created', {
 *   id: '123',
 *   username: 'john',
 *   email: 'john@example.com',
 *   createdAt: new Date().toISOString(),
 * });
 * ```
 */
export class UserEvents extends TypedEventEmitter<typeof UserEventSchemas> {
  constructor() {
    super(UserEventSchemas);
  }
}

// Export singleton instance for convenience
export const userEvents = new UserEvents();
