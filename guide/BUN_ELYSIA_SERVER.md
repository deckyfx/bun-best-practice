# ElysiaJS Full-Stack Server

**ElysiaJS setup with React, Eden Treaty, and Tailwind CSS.**

## When to Use ElysiaJS

**Use ElysiaJS for:**
- Advanced routing (middleware, guards, plugins)
- Complex REST/GraphQL APIs
- Ecosystem compatibility (OpenAPI, CORS, etc.)
- Type-safe client generation (Eden Treaty)
- Full-stack React applications

**Use native Bun instead for:**
- Simple APIs without complex routing
- Prototypes and small projects
- Minimal dependencies requirement

## Setup Questions

**When creating ElysiaJS project, ask user:**
- Does it need React?
- Does it need Tailwind CSS?

## Minimal ElysiaJS Setup

### Install Dependencies

```bash
bun add elysia
```

### Basic API Server

**Simple ElysiaJS server without React:**

```typescript
import { Elysia } from "elysia";

const app = new Elysia()
  .get("/", () => "Hello World!")
  .get("/api/health", () => ({ status: "ok" }))
  .listen(3000);

console.log(`Server running at http://localhost:${app.server?.port}`);

export type App = typeof app;
```

## ElysiaJS + React with HMR

**Full-stack setup with Hot Module Replacement.**

### Directory Structure

```
src/
├── server.ts           # Main server
├── plugins/
│   ├── routeApi.ts     # API routes plugin
│   └── routeApp.ts     # React app plugin
└── public/
    ├── index.html      # HTML entry point
    └── index.tsx       # React app
```

### Install Dependencies

```bash
bun add elysia react react-dom
bun add -d @types/react @types/react-dom
```

### Main Server (src/server.ts)

```typescript
import { Elysia } from "elysia";
import { apiPlugin } from "./plugins/routeApi";
import { appPlugin } from "./plugins/routeApp";

const app = new Elysia()
  .use(apiPlugin)    // API routes first
  .use(appPlugin)    // React app last (wildcard route)
  .listen(3000);

console.log(`Server running at http://localhost:3000`);

export type App = typeof app;
```

**Key points:**
- Export `App` type for Eden Treaty
- API routes before wildcard React route
- Plugin composition for modular architecture

### API Plugin (src/plugins/routeApi.ts)

```typescript
import { Elysia, t } from "elysia";

export const apiPlugin = new Elysia({ prefix: "/api" })
  .get("/hello", () => {
    return { message: "Hello from API!" };
  })
  .post("/echo", ({ body }) => {
    return { echo: body };
  }, {
    body: t.Object({
      message: t.String(),
    }),
  });
```

**Features:**
- Route prefixing (`/api`)
- Type validation with `t` schema
- Plugin isolation

### React App Plugin (src/plugins/routeApp.ts)

```typescript
import { Elysia } from "elysia";
import index from "../public/index.html";

export const appPlugin = new Elysia()
  .get("/", index)
  .get("/*", index);  // Client-side routing
```

**Key points:**
- Import HTML directly (enables HMR)
- Wildcard route for client-side routing

### HTML Entry (src/public/index.html)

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
    <script type="module" src="index.tsx"></script>
  </body>
</html>
```

### React App (src/public/index.tsx)

```typescript
import React from "react";
import ReactDOM from "react-dom/client";

function App() {
  return <h1>Hello World!</h1>;
}

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(<App />);
}
```

### Run the Server

```bash
bun run src/server.ts
```

Visit http://localhost:3000 - HMR enabled automatically!

## Type-Safe API with Eden Treaty

**IMPORTANT: Always use Eden Treaty for client-server communication - NEVER use `fetch` directly.**

### Why Eden Treaty?

✅ **Full type safety** - TypeScript knows request/response types
✅ **Autocomplete** - Get suggestions for routes and properties
✅ **Compile-time validation** - Catch errors before runtime
✅ **Refactor-safe** - Rename server routes, client updates automatically
✅ **No manual types** - Types derived directly from server

### Install Eden Treaty

```bash
bun add @elysiajs/eden
```

### Setup Client (src/lib/api.ts)

**IMPORTANT: Use `window.location.origin` to avoid CORS issues**

```typescript
import { treaty } from "@elysiajs/eden";
import type { App } from "../server";

/**
 * Type-safe API client using Eden Treaty
 *
 * **CLIENT-SIDE ONLY**: Uses window.location.origin to match the current domain/port.
 * This ensures API calls are made to the same server serving the page,
 * preventing CORS issues when accessing via different IPs/domains.
 *
 * Provides full type safety for all API calls with autocomplete support.
 * NEVER use fetch() directly - always use this api client for type safety.
 */
export const api = treaty<App>(
  typeof window !== "undefined"
    ? window.location.origin // Includes protocol, hostname, and port
    : "http://localhost:3000" // Fallback for SSR (not used in this setup)
);
```

**Why `window.location.origin`?**

✅ **No CORS issues** - Always uses same origin as the page
✅ **Works with any port** - No hardcoded port numbers
✅ **Proxy-friendly** - Works behind reverse proxies (Nginx, etc.)
✅ **Protocol-aware** - Handles both HTTP and HTTPS correctly

**Bad Practice:**
```typescript
// ❌ DON'T - Hardcoded URL causes CORS issues
export const api = treaty<App>("localhost:3000");

// ❌ DON'T - Missing protocol
export const api = treaty<App>(`${window.location.hostname}:${window.location.port}`);
```

### Use in React Components

```typescript
import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { api } from "./lib/api";

function App() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    // Type-safe API call - autocomplete and type checking!
    api.api.hello.get().then(({ data }) => {
      if (data) {
        setMessage(data.message);  // ✅ TypeScript knows the shape
      }
    });
  }, []);

  const handleEcho = async () => {
    // POST with type-safe body
    const { data } = await api.api.echo.post({
      message: "Hello Server!",  // ✅ TypeScript validates this
    });

    if (data) {
      console.log(data.echo);  // ✅ TypeScript knows this exists
    }
  };

  return (
    <div>
      <h1>{message}</h1>
      <button onClick={handleEcho}>Echo</button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(<App />);
}
```

### Anti-Pattern (Don't Do This)

```typescript
// ❌ BAD - No type safety, manual types, prone to errors
const response = await fetch("/api/hello");
const data: { message: string } = await response.json();  // Manual typing!

// ✅ GOOD - Full type safety from server
const { data } = await api.api.hello.get();  // Types automatic!
```

## Adding Tailwind CSS

### Install Dependencies

```bash
bun add tailwindcss
bun add -d bun-plugin-tailwind
```

### Configure bunfig.toml

```toml
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

### Create Styles (src/public/global.css)

```css
@import "tailwindcss";

/* Your custom styles */
:root {
  font-family: system-ui, sans-serif;
}
```

### Update HTML

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>My App</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <!-- bun-plugin-tailwind serves this automatically -->
    <link rel="stylesheet" href="tailwindcss" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="index.tsx"></script>
  </body>
</html>
```

**No tailwind.config.js needed!** Plugin handles everything.

### Use Tailwind in React

```typescript
function App() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <h1 className="text-4xl font-bold text-blue-600">
        Hello Tailwind!
      </h1>
    </div>
  );
}
```

## Advanced ElysiaJS Features

### Middleware

```typescript
import { Elysia } from "elysia";

const app = new Elysia()
  .onBeforeHandle(({ request }) => {
    console.log(`${request.method} ${request.url}`);
  })
  .get("/", () => "Hello!");
```

### Guards & Validation

```typescript
import { Elysia, t } from "elysia";

const app = new Elysia()
  .guard({
    body: t.Object({
      username: t.String(),
      password: t.String({ minLength: 8 }),
    }),
  })
  .post("/register", ({ body }) => {
    // body is fully typed and validated
    return { success: true };
  });
```

### Error Handling

```typescript
import { Elysia } from "elysia";

const app = new Elysia()
  .onError(({ code, error }) => {
    if (code === "NOT_FOUND") {
      return { error: "Route not found" };
    }
    return { error: error.message };
  })
  .get("/", () => "Hello!");
```

## Benefits

⚡ **Fast HMR** - Bun's built-in hot module replacement
🔥 **No build step** - TypeScript and React work directly
🎯 **Type safety** - End-to-end type safety with Eden Treaty
📦 **Single bundle** - Backend and frontend in one project
🎨 **Modern stack** - React, TypeScript, Tailwind out of the box
