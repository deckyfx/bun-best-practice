# Bun Project Initialization

**Guidelines for creating and structuring new Bun projects.**

## Creating New Bun Projects

**When creating a new Bun project, unless the context is clear, ask user which type of Bun project they want to create.**

### Context Clues (Don't Ask if Clear)

- "blank bun", "simple bun", "basic bun" → **Simple Bun Project**
- "web server", "API server", "elysia" → **Web Server Project**
- "full-stack", "react app" → **Web Server Project with React**

## Project Types

### 1. Simple Bun Project

**No web server or frontend framework.**

**Initialization Steps:**
1. Run `bun init -y` to create basic structure
2. Create `src/` directory
3. Move/create `src/index.ts` as main entry point
4. Create `src/env-config.ts` for typed environment access (see @BUN_ENV_CONFIG.md)
5. Create `.env` file with default configuration
6. Update `package.json`:
   - Set `module: "src/index.ts"`
   - Add `scripts`:
     - `"dev": "bun run src/index.ts"`
     - `"typecheck": "tsc --noEmit"`
7. Remove root `index.ts` if created by `bun init`

**Example `package.json`:**
```json
{
  "name": "my-bun-project",
  "module": "src/index.ts",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "bun run src/index.ts",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@types/bun": "latest"
  },
  "peerDependencies": {
    "typescript": "^5"
  }
}
```

**Directory Structure:**
```
project/
├── src/
│   ├── index.ts
│   └── env-config.ts
├── .env
├── package.json
├── tsconfig.json
└── bun.lock
```

### 2. Web Server Project

**Choose implementation based on complexity:**

#### Simple Web Server (Native Bun)
- See @BUN_BASIC_SERVER.md
- Use when: Simple APIs, prototypes, minimal dependencies

#### Full-Stack Server (ElysiaJS)
- See @BUN_ELYSIA_SERVER.md
- Use when: Complex routing, React integration, type-safe APIs

**When creating web server project, ask:**
- Does it need React?
- Does it need Tailwind CSS?

## Post-Initialization Checklist

**After creating any Bun project:**

✅ All code inside `src/` directory
✅ Environment config created (`.env` + typed config class)
✅ Scripts configured in `package.json` (`dev`, `typecheck`)
✅ TSDoc added to all functions/classes
✅ Type checking passes (`bun run typecheck`)
✅ `.gitignore` includes:
```
node_modules/
.env
dist/
*.log
```

## Common Setup Patterns

**Add database access:**
- See @BUN_DATABASE.md
- Use Drizzle ORM with Repository Store pattern

**Add error handling:**
- See @BUN_ERROR_HANDLING.md
- Use Go-style error handling for type safety

**Configure environment:**
- See @BUN_ENV_CONFIG.md
- Create singleton class for typed env access
