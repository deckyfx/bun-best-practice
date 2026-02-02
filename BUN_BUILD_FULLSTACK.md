# Building Fullstack Bun Applications

**Bundle server + HTML + React + Tailwind into a single executable file.**

## When to Use

**Use fullstack build for:**
- Production deployment (single binary distribution)
- Containerized applications (minimal Docker images)
- Standalone executables (no external dependencies)
- Serverless/edge deployments

**Keep development mode for:**
- Local development with HMR
- Rapid iteration and testing
- Debugging and troubleshooting

## Core Concept

**Pattern**: Build script → Standalone executable

```typescript
// build.ts
import twPlugin from "bun-plugin-tailwind";

const result = await Bun.build({
  entrypoints: ["./src/index.ts"],
  compile: {
    outfile: "./app",  // Single executable output
  },
  plugins: [twPlugin],
  minify: true,
  sourcemap: true,
  target: "bun",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});
```

**Result**: `./app` executable that bundles everything:
- ✅ Server code (ElysiaJS/native Bun)
- ✅ HTML files
- ✅ React application
- ✅ Tailwind CSS (compiled and minified)
- ✅ All dependencies
- ✅ Environment variables (via `define`)

## Build Script Template

### Basic Build Script (build.ts)

```typescript
import twPlugin from "bun-plugin-tailwind";

console.log("📦 Building fullstack application...");

const result = await Bun.build({
  // Entry point (your main server file)
  entrypoints: ["./src/index.ts"],

  // Compile to standalone executable
  compile: {
    outfile: "./app",
  },

  // Plugins
  plugins: [
    twPlugin,  // Tailwind CSS compilation
  ],

  // Optimization
  minify: true,        // Minify code for smaller size
  sourcemap: true,     // Generate sourcemaps for debugging

  // Bytecode compilation (optional - faster startup, no top-level await)
  // bytecode: true,

  // Target runtime
  target: "bun",

  // Define environment variables at build time
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});

// Check build result
if (!result.success) {
  console.error("❌ Build failed");
  process.exit(1);
}

console.log("✅ Build completed successfully!");
console.log(`   Executable: ./app`);
console.log(`   Size: ${(result.outputs[0]?.size ?? 0) / 1024 / 1024} MB`);
```

**File location:** `build.ts` (project root)

### Advanced Build Script (with error handling)

```typescript
import twPlugin from "bun-plugin-tailwind";

interface BuildConfig {
  outfile: string;
  minify: boolean;
  sourcemap: boolean;
  bytecode?: boolean;
  env: "production" | "staging" | "development";
}

async function buildApp(config: BuildConfig): Promise<void> {
  console.log(`📦 Building for ${config.env}...`);

  const result = await Bun.build({
    entrypoints: ["./src/index.ts"],
    compile: {
      outfile: config.outfile,
    },
    plugins: [twPlugin],
    minify: config.minify,
    sourcemap: config.sourcemap,
    bytecode: config.bytecode,
    target: "bun",
    define: {
      "process.env.NODE_ENV": JSON.stringify(config.env),
      "process.env.BUILD_TIME": JSON.stringify(new Date().toISOString()),
    },
  });

  if (!result.success) {
    console.error("❌ Build failed:");
    for (const log of result.logs) {
      console.error(`   ${log.message}`);
    }
    process.exit(1);
  }

  const output = result.outputs[0];
  if (output) {
    const sizeMB = (output.size / 1024 / 1024).toFixed(2);
    console.log("✅ Build completed successfully!");
    console.log(`   Executable: ${config.outfile}`);
    console.log(`   Size: ${sizeMB} MB`);
    console.log(`   Environment: ${config.env}`);
  }
}

// Build configurations
const configs: Record<string, BuildConfig> = {
  production: {
    outfile: "./app",
    minify: true,
    sourcemap: false,  // Disable for production
    bytecode: true,     // Enable for faster startup
    env: "production",
  },
  staging: {
    outfile: "./app-staging",
    minify: true,
    sourcemap: true,
    env: "staging",
  },
  development: {
    outfile: "./app-dev",
    minify: false,
    sourcemap: true,
    env: "development",
  },
};

// Get build mode from CLI args
const mode = Bun.argv[2] ?? "production";
const config = configs[mode];

if (!config) {
  console.error(`❌ Unknown build mode: ${mode}`);
  console.log(`   Available modes: ${Object.keys(configs).join(", ")}`);
  process.exit(1);
}

await buildApp(config);
```

## Package.json Scripts

### Basic Scripts

```json
{
  "scripts": {
    "dev": "bun run src/index.ts",
    "build": "bun run build.ts",
    "start": "./app",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@types/bun": "latest",
    "bun-plugin-tailwind": "latest"
  }
}
```

### Advanced Scripts (multi-environment)

```json
{
  "scripts": {
    "dev": "bun run src/index.ts",
    "build": "bun run build.ts production",
    "build:staging": "bun run build.ts staging",
    "build:dev": "bun run build.ts development",
    "start": "./app",
    "typecheck": "tsc --noEmit",
    "clean": "rm -f ./app ./app-staging ./app-dev"
  }
}
```

## Build Options Explained

### compile

```typescript
compile: {
  outfile: "./app",  // Output executable path
}
```

**Enables standalone executable compilation** - bundles everything into a single binary file.

### minify

```typescript
minify: true,  // Minify code for smaller size
```

**Recommended for production** - reduces file size by removing whitespace and shortening variable names.

- `true`: Production (smaller size, harder to debug)
- `false`: Development (readable code, easier debugging)

### sourcemap

```typescript
sourcemap: true,  // Generate sourcemaps
```

**Debug production issues with source maps:**

- `true`: Enable sourcemaps (easier debugging, larger file)
- `false`: Disable sourcemaps (smaller file, harder debugging)
- `"inline"`: Inline sourcemaps in executable
- `"external"`: Separate `.map` files

### bytecode (optional)

```typescript
bytecode: true,  // Compile to bytecode for faster startup
```

**Faster startup time but with restrictions:**

- ✅ Faster execution (pre-compiled bytecode)
- ⚠️ No top-level `await` allowed
- ⚠️ Requires compatible Bun version

**When to use:**
- Production with no top-level await
- Serverless/edge functions (faster cold starts)

**When to avoid:**
- Code uses top-level await
- Need maximum compatibility

### target

```typescript
target: "bun",  // Target Bun runtime
```

**Always use `"bun"` for Bun applications.**

### define

```typescript
define: {
  "process.env.NODE_ENV": JSON.stringify("production"),
  "process.env.API_URL": JSON.stringify("https://api.example.com"),
  "process.env.VERSION": JSON.stringify("1.0.0"),
}
```

**Replace environment variables at build time:**

- Statically replaces values during build
- No runtime environment lookup needed
- Use `JSON.stringify()` to ensure proper string escaping

## Tailwind Integration

### Install Plugin

```bash
bun add -d bun-plugin-tailwind
```

### Import in Build Script

```typescript
import twPlugin from "bun-plugin-tailwind";

const result = await Bun.build({
  // ...
  plugins: [twPlugin],
});
```

**What it does:**
- Compiles Tailwind CSS during build
- Bundles CSS into executable
- Handles `<link rel="stylesheet" href="tailwindcss" />`
- No separate CSS files needed

**Configuration:**
- No `tailwind.config.js` needed (plugin auto-configures)
- Works with `bunfig.toml` in development
- Compiles CSS at build time for production

## Build Workflow

### Development

```bash
# Run with HMR (Hot Module Replacement)
bun run dev
```

**Features:**
- Hot reload on file changes
- Fast feedback loop
- Easy debugging

### Production Build

```bash
# 1. Type check
bun run typecheck

# 2. Build executable
bun run build

# 3. Run executable
./app
```

**Result:**
- Single standalone executable
- All dependencies bundled
- Ready for deployment

## Deployment

### Docker

**Minimal Dockerfile:**

```dockerfile
FROM oven/bun:1 AS builder

WORKDIR /app
COPY package.json bun.lock ./
RUN bun install

COPY . .
RUN bun run build

# Runtime stage (minimal image)
FROM gcr.io/distroless/base
COPY --from=builder /app/app /app

EXPOSE 3000
CMD ["/app"]
```

**Benefits:**
- Tiny final image (only executable + runtime)
- No source code in production image
- Fast deployment

### Direct Deployment

```bash
# 1. Build on local machine or CI
bun run build

# 2. Copy executable to server
scp ./app user@server:/opt/myapp/

# 3. Run on server
ssh user@server
/opt/myapp/app
```

### Systemd Service

```ini
[Unit]
Description=My Bun App
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/myapp
ExecStart=/opt/myapp/app
Restart=always

[Install]
WantedBy=multi-user.target
```

## Environment Variables

### Build-Time vs Runtime

**Build-time (recommended for production):**

```typescript
// build.ts
define: {
  "process.env.NODE_ENV": JSON.stringify("production"),
  "process.env.API_URL": JSON.stringify("https://api.example.com"),
}
```

**Benefits:**
- ✅ Values embedded at build time
- ✅ No runtime environment lookup
- ✅ Smaller executable (dead code elimination)

**Runtime (use for dynamic values):**

```typescript
// src/env-config.ts
get API_URL(): string {
  return Bun.env.API_URL ?? "https://api.example.com";
}
```

**Benefits:**
- ✅ Different values per environment
- ✅ No rebuild needed to change values
- ⚠️ Requires environment variables set at runtime

### Best Practice: Hybrid Approach

```typescript
// build.ts
define: {
  // Static values (never change)
  "process.env.NODE_ENV": JSON.stringify("production"),
  "process.env.APP_VERSION": JSON.stringify("1.0.0"),
}

// src/env-config.ts
class EnvConfig {
  // Build-time values
  get NODE_ENV(): string {
    return process.env.NODE_ENV; // Replaced at build time
  }

  // Runtime values
  get DATABASE_URL(): string {
    const url = Bun.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is required");
    }
    return url;
  }

  get API_KEY(): string | undefined {
    return Bun.env.API_KEY; // Optional runtime value
  }
}
```

## Best Practices

### Type Check Before Build

```bash
# Always run typecheck first
bun run typecheck && bun run build
```

**Catch errors before production deployment.**

### Use Bytecode for Production (If Possible)

```typescript
// build.ts
bytecode: process.env.NODE_ENV === "production",
```

**Faster startup but requires no top-level await.**

### Enable Minification for Production

```typescript
minify: process.env.NODE_ENV === "production",
```

**Smaller executable size in production.**

### Separate Build Configs

```typescript
const isProd = process.env.NODE_ENV === "production";

const result = await Bun.build({
  minify: isProd,
  sourcemap: !isProd,  // Disable in production
  bytecode: isProd,
  // ...
});
```

### Test Executable Before Deployment

```bash
# Build
bun run build

# Test locally
./app

# Verify endpoints
curl http://localhost:3000/api/health
```

## Troubleshooting

### Build Errors

**"Cannot find module":**
- Ensure all imports use correct paths
- Check `package.json` dependencies are installed
- Verify TypeScript paths in `tsconfig.json`

**"Top-level await not supported with bytecode":**
- Remove top-level `await` or disable `bytecode: true`
- Move async initialization to function

**Build succeeds but executable fails:**
- Check runtime environment variables (if not using `define`)
- Verify file permissions (`chmod +x ./app`)
- Test with `./app` directly

### Size Optimization

**Executable too large:**
- Enable `minify: true`
- Enable `bytecode: true` (if compatible)
- Remove unused dependencies
- Use `define` for environment variables (enables tree-shaking)

### Performance Issues

**Slow startup:**
- Enable `bytecode: true` for faster startup
- Reduce dependency count
- Optimize database connections (lazy initialization)

## Complete Example

**Project structure:**

```
project/
├── src/
│   ├── index.ts           # Main server
│   ├── public/
│   │   ├── index.html
│   │   └── index.tsx      # React app
│   └── env-config.ts
├── build.ts               # Build script
├── package.json
└── tsconfig.json
```

**build.ts:**

```typescript
import twPlugin from "bun-plugin-tailwind";

const result = await Bun.build({
  entrypoints: ["./src/index.ts"],
  compile: { outfile: "./app" },
  plugins: [twPlugin],
  minify: true,
  sourcemap: true,
  target: "bun",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});

if (!result.success) {
  console.error("Build failed");
  process.exit(1);
}

console.log("✅ Build completed!");
```

**package.json:**

```json
{
  "scripts": {
    "dev": "bun run src/index.ts",
    "build": "bun run typecheck && bun run build.ts",
    "start": "./app",
    "typecheck": "tsc --noEmit"
  }
}
```

**Workflow:**

```bash
# Development
bun run dev

# Production build
bun run build

# Deploy
./app
```

## Integration with Other Guides

- **See @BUN_ELYSIA_SERVER.md** for ElysiaJS + React + Tailwind setup
- **See @BUN_ENV_CONFIG.md** for environment variable management
- **See @BUN_TYPE_SAFETY.md** for type checking before builds
- **See @BUN_DATABASE.md** for database integration in builds
