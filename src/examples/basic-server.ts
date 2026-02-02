/**
 * Basic Bun Server Example
 *
 * Demonstrates native Bun serve() with:
 * - Route configuration
 * - HTTP method handlers
 * - Route parameters
 * - Error handling integration
 * - Environment configuration
 *
 * Run: bun run src/examples/basic-server.ts
 */

import { serve } from "bun";
import { envConfig } from "../env-config";
import { catchError } from "../lib/error-handler";
import { ValidationError, NotFoundError } from "../errors/custom-errors";

// Example in-memory data store
const users = new Map<string, { id: string; name: string; email: string }>();

// Seed some data
users.set("1", { id: "1", name: "John Doe", email: "john@example.com" });
users.set("2", { id: "2", name: "Jane Smith", email: "jane@example.com" });

/**
 * Example async function with error handling
 */
async function fetchUser(id: string): Promise<{ id: string; name: string; email: string }> {
  // Simulate async operation
  await Bun.sleep(10);

  if (id.length < 1) {
    ValidationError.throw("User ID is required", "id");
  }

  const user = users.get(id);
  if (!user) {
    NotFoundError.throw("User");
  }

  return user;
}

const server = serve({
  routes: {
    // Simple GET endpoint
    "/": async () => {
      return Response.json({
        message: "Basic Bun Server",
        endpoints: {
          health: "GET /api/health",
          users: "GET /api/users",
          user: "GET /api/users/:id",
          create: "POST /api/users",
          update: "PUT /api/users/:id",
          delete: "DELETE /api/users/:id",
        },
      });
    },

    // Health check endpoint
    "/api/health": async () => {
      return Response.json({
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      });
    },

    // HTTP method handlers
    "/api/users": {
      // GET all users
      async GET() {
        return Response.json({
          users: Array.from(users.values()),
          count: users.size,
        });
      },

      // POST create user
      async POST(req) {
        const [error, body] = await catchError(req.json());

        if (error) {
          return Response.json(
            { error: "Invalid JSON body" },
            { status: 400 }
          );
        }

        // Type assertion for body
        const data = body as { name?: string; email?: string };

        // Validate body
        if (!data.name || !data.email) {
          return Response.json(
            { error: "Name and email are required" },
            { status: 400 }
          );
        }

        // Create new user
        const id = String(users.size + 1);
        const user = { id, name: data.name, email: data.email };
        users.set(id, user);

        return Response.json(user, { status: 201 });
      },
    },

    // Route parameters with error handling
    "/api/users/:id": {
      // GET single user
      async GET(req) {
        const { id } = req.params;

        // Use Go-style error handling
        const [error, user] = await catchError(fetchUser(id));

        if (error) {
          if (error instanceof ValidationError) {
            return Response.json(
              { error: error.message, field: error.field },
              { status: 400 }
            );
          }

          if (error instanceof NotFoundError) {
            return Response.json(
              { error: error.message },
              { status: 404 }
            );
          }

          return Response.json(
            { error: "Internal server error" },
            { status: 500 }
          );
        }

        return Response.json(user);
      },

      // PUT update user
      async PUT(req) {
        const { id } = req.params;

        const [fetchError, user] = await catchError(fetchUser(id));
        if (fetchError) {
          return Response.json(
            { error: "User not found" },
            { status: 404 }
          );
        }

        const [bodyError, body] = await catchError(req.json());
        if (bodyError) {
          return Response.json(
            { error: "Invalid JSON body" },
            { status: 400 }
          );
        }

        // Type assertion for body
        const data = body as { name?: string; email?: string };

        // Update user
        const updated = {
          ...user,
          name: data.name ?? user.name,
          email: data.email ?? user.email,
        };
        users.set(id, updated);

        return Response.json(updated);
      },

      // DELETE user
      async DELETE(req) {
        const { id } = req.params;

        if (!users.has(id)) {
          return Response.json(
            { error: "User not found" },
            { status: 404 }
          );
        }

        users.delete(id);

        return Response.json(
          { message: "User deleted successfully" },
          { status: 200 }
        );
      },
    },

    // Example with query parameters
    "/api/search": async (req) => {
      const url = new URL(req.url);
      const query = url.searchParams.get("q");
      const limit = parseInt(url.searchParams.get("limit") ?? "10", 10);

      if (!query) {
        return Response.json(
          { error: "Query parameter 'q' is required" },
          { status: 400 }
        );
      }

      // Search users by name
      const results = Array.from(users.values())
        .filter((user) =>
          user.name.toLowerCase().includes(query.toLowerCase())
        )
        .slice(0, limit);

      return Response.json({
        query,
        results,
        count: results.length,
      });
    },
  },

  port: envConfig.SERVER_PORT,
  development: envConfig.isDevelopment,
});

console.log(`🚀 Basic Bun Server running at http://localhost:${server.port}`);
console.log(`   Environment: ${envConfig.NODE_ENV}`);
console.log(`   Development mode: ${envConfig.isDevelopment}`);
console.log(`\n📍 Endpoints:`);
console.log(`   GET  http://localhost:${server.port}/`);
console.log(`   GET  http://localhost:${server.port}/api/health`);
console.log(`   GET  http://localhost:${server.port}/api/users`);
console.log(`   POST http://localhost:${server.port}/api/users`);
console.log(`   GET  http://localhost:${server.port}/api/users/:id`);
console.log(`   PUT  http://localhost:${server.port}/api/users/:id`);
console.log(`   DEL  http://localhost:${server.port}/api/users/:id`);
console.log(`   GET  http://localhost:${server.port}/api/search?q=john&limit=5`);
