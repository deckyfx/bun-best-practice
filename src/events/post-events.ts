import { Type } from "@sinclair/typebox";
import { TypedEventEmitter } from "../lib/typed-event-emitter";

/**
 * Post event schemas using TypeBox
 */
export const PostEventSchemas = {
  /**
   * Emitted when a post is published
   */
  "post:published": Type.Object({
    postId: Type.String(),
    authorId: Type.String(),
    title: Type.String(),
    publishedAt: Type.String(),
  }),

  /**
   * Emitted when a post is unpublished
   */
  "post:unpublished": Type.Object({
    postId: Type.String(),
    reason: Type.Optional(Type.String()),
  }),

  /**
   * Emitted when a post receives a comment
   */
  "post:commented": Type.Object({
    postId: Type.String(),
    commentId: Type.String(),
    authorId: Type.String(),
  }),
} as const;

/**
 * PostEvents - Type-safe event emitter for post-related events
 */
export class PostEvents extends TypedEventEmitter<typeof PostEventSchemas> {
  constructor() {
    super(PostEventSchemas);
  }
}

// Export singleton instance
export const postEvents = new PostEvents();
