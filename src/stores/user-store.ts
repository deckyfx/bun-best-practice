import { db } from "../db";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";
import type { User, NewUser } from "../db/schema";
import { userEvents } from "../events/user-events";

/**
 * UserStore - Repository for user database operations
 */
export class UserStore {
  /**
   * Find user by ID
   */
  static async findById(id: number): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return result[0] ?? null;
  }

  /**
   * Find user by username
   */
  static async findByUsername(username: string): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    return result[0] ?? null;
  }

  /**
   * Get all users
   */
  static async findAll(): Promise<User[]> {
    return await db.select().from(users);
  }

  /**
   * Create new user
   */
  static async create(data: NewUser): Promise<User> {
    const result = await db.insert(users).values(data).returning();
    const user = result[0];

    if (!user) {
      throw new Error("Failed to create user");
    }

    // Emit user:created event
    userEvents.emit("user:created", {
      id: user.id.toString(),
      username: user.username,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    });

    return user;
  }

  /**
   * Update user by ID
   */
  static async update(id: number, data: Partial<NewUser>): Promise<User | null> {
    const result = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();

    return result[0] ?? null;
  }

  /**
   * Delete user by ID
   */
  static async delete(id: number): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    const deleted = result.length > 0;

    if (deleted) {
      // Emit user:deleted event
      userEvents.emit("user:deleted", {
        id: id.toString(),
      });
    }

    return deleted;
  }

  /**
   * Sign up new user with password hashing
   */
  static async signup(username: string, email: string, password: string): Promise<User> {
    // Hash password using Bun's native password hashing
    const hashedPassword = await Bun.password.hash(password);

    return await UserStore.create({
      username,
      email,
      password: hashedPassword,
    });
  }

  /**
   * Sign in user with password verification
   */
  static async signin(username: string, password: string): Promise<User | null> {
    const user = await UserStore.findByUsername(username);

    if (!user) {
      return null;
    }

    // Verify password using Bun's native password verification
    const isValid = await Bun.password.verify(password, user.password);

    if (!isValid) {
      return null;
    }

    // Emit user:signedIn event
    userEvents.emit("user:signedIn", {
      id: user.id.toString(),
      username: user.username,
    });

    return user;
  }
}
