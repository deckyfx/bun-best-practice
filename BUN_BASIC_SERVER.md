# Basic Web Server (Native Bun)

**Simple web servers using Bun's native `serve()` with routes config.**

## When to Use

**Use native Bun server for:**
- Simple APIs without complex routing needs
- Prototypes and small projects
- Minimal dependencies requirement
- Learning Bun's native capabilities

**Use ElysiaJS instead when:**
- Need advanced routing (middleware, guards, plugins)
- Building complex REST/GraphQL APIs
- Want ecosystem compatibility (OpenAPI, CORS, etc.)
- Require type-safe client generation (Eden Treaty)

## Key Features

✅ Native Bun routing with `routes` object
✅ Direct HTML imports with automatic bundling
✅ HTTP method handlers (GET, POST, PUT, DELETE)
✅ Route parameters (`:id`, `:slug`, etc.)
✅ Hot reloading in development mode
✅ No external dependencies

## Template Structure

### Basic API Server

**Simple REST API with route parameters:**

```typescript
import { serve } from "bun";

const server = serve({
  routes: {
    // Simple GET endpoint
    "/api/health": async (req) => {
      return Response.json({ status: "ok" });
    },

    // HTTP method handlers (Bun v1.2.3+)
    "/api/users": {
      async GET(req) {
        // Fetch users from database
        const users = await db.query("SELECT * FROM users");
        return Response.json(users);
      },
      async POST(req) {
        const body = await req.json();
        // Create user
        const user = await db.insert("users", body);
        return Response.json(user, { status: 201 });
      },
    },

    // Route parameters
    "/api/users/:id": async (req) => {
      const { id } = req.params;
      const user = await db.findById("users", id);

      if (!user) {
        return Response.json(
          { error: "User not found" },
          { status: 404 }
        );
      }

      return Response.json(user);
    },
  },

  port: 3000,
  development: true, // Enable HMR and detailed errors
});

console.log(`Server running at ${server.url}`);
```

### Server with HTML Pages

**Serve HTML pages with automatic bundling:**

```typescript
import { serve } from "bun";
import homepage from "./public/index.html";
import dashboard from "./public/dashboard.html";

const server = serve({
  routes: {
    // HTML routes - auto-bundled with HMR
    "/": homepage,
    "/dashboard": dashboard,

    // API endpoints
    "/api/data": {
      async GET(req) {
        return Response.json({ message: "Hello from API!" });
      },
    },
  },

  port: 3000,
  development: true,
});

console.log(`Server running at ${server.url}`);
```

**HTML with TypeScript/React (src/public/index.html):**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>My App</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body>
    <div id="root"></div>
    <!-- Bun automatically bundles and transpiles this -->
    <script type="module" src="app.tsx"></script>
  </body>
</html>
```

## Request Handling

### Accessing Request Data

```typescript
"/api/example": async (req) => {
  // URL parameters
  const { id, slug } = req.params;

  // Query parameters
  const url = new URL(req.url);
  const page = url.searchParams.get("page");

  // Headers
  const token = req.headers.get("authorization");

  // JSON body
  const body = await req.json();

  // Form data
  const formData = await req.formData();

  return Response.json({ success: true });
}
```

### Response Types

```typescript
// JSON response
return Response.json({ data: "value" });

// With status code
return Response.json({ error: "Not found" }, { status: 404 });

// Custom headers
return Response.json(
  { data: "value" },
  {
    headers: {
      "X-Custom-Header": "value",
      "Cache-Control": "max-age=3600",
    },
  }
);

// Text response
return new Response("Plain text", {
  headers: { "Content-Type": "text/plain" },
});

// Redirect
return Response.redirect("/new-url", 302);
```

## Directory Structure

**Recommended structure for basic server:**

```
src/
├── server.ts           # Main server file
├── routes/             # Route handlers (optional)
│   ├── api.ts
│   └── health.ts
├── public/             # Static HTML/assets
│   ├── index.html
│   └── app.tsx
└── env-config.ts       # Environment config
```

## Development Mode

**Enable development features:**

```typescript
const server = serve({
  routes: { /* ... */ },

  development: true,  // Enables:
                      // - Hot Module Replacement (HMR)
                      // - Detailed error messages
                      // - Source maps
                      // - Auto-reload on file changes
});
```

**Production mode:**

```typescript
const server = serve({
  routes: { /* ... */ },

  development: false,  // Optimized for:
                       // - Performance
                       // - Smaller bundles
                       // - Security (no stack traces)
});
```

## Error Handling

**Handle errors with Go-style patterns (see @BUN_ERROR_HANDLING.md):**

```typescript
import { catchError } from "./lib/error-handler";

"/api/users/:id": async (req) => {
  const { id } = req.params;

  // Go-style error handling
  const [error, user] = await catchError(fetchUser(id));

  if (error) {
    return Response.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return Response.json(user);
}
```

## Integration with Other Components

**Environment configuration:**
```typescript
import { envConfig } from "./env-config";

const server = serve({
  routes: { /* ... */ },
  port: envConfig.SERVER_PORT,
  development: envConfig.NODE_ENV === "development",
});
```

**Database access:**
```typescript
import { UserStore } from "./stores/user-store";

"/api/users": {
  async GET(req) {
    const users = await UserStore.findAll();
    return Response.json(users);
  },
}
```

## Performance Tips

**Optimize for production:**
- Set `development: false` in production
- Use caching headers for static content
- Implement rate limiting for APIs
- Use Bun's native compression for responses

**Example with caching:**

```typescript
"/api/static-data": async (req) => {
  return Response.json(
    { data: staticData },
    {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "ETag": generateETag(staticData),
      },
    }
  );
}
```
