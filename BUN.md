# Bun Development Guidelines

**Core documentation index for Bun project development.**

## Core Principles

**Prefer Bun over Node.js unless explicitly overridden.**

**Always use the latest Bun version unless explicitly overridden.**

**Prefer Bun native tools instead of Node.js unless explicitly overridden.**
- Example: Use `Bun.file()` instead of Node.js `fs` module

## General Guidelines

**NEVER run the server unless explicitly told to do so.** The user will manage the server themselves (e.g., `bun run dev`).

## Documentation Standards

**Write concise inline TSDoc for functions, classes, and methods.**

**Add comments explaining complex logic.**

## Project Structure

**Always put all code inside `./src` directory.**

**When creating new Bun projects, always restructure files and folders and update `package.json` accordingly.**

## Production Builds

**For production deployment, build fullstack apps into a single executable.**

**See @BUN_BUILD_FULLSTACK.md for complete build guide.**

## Topic Guides

**Load relevant guides based on task:**

- **@BUN_PROJECT_INIT.md** - Creating new projects, initialization steps
- **@BUN_BASIC_SERVER.md** - Native Bun serve() routing for simple servers
- **@BUN_ELYSIA_SERVER.md** - ElysiaJS with React, Eden Treaty, Tailwind
- **@BUN_BUILD_FULLSTACK.md** - Build fullstack apps into single executable
- **@BUN_ENV_CONFIG.md** - Type-safe environment configuration
- **@BUN_TYPE_SAFETY.md** - TypeScript guidelines and type checking
- **@BUN_ERROR_HANDLING.md** - Go-style error handling patterns
- **@BUN_DATABASE.md** - Database access with Drizzle ORM and Repository pattern
- **@BUN_EVENT_EMITTER.md** - Type-safe event emitters with TypeBox validation
- **@BUN_QUEUE.md** - Queue engine for sequential payload processing
- **@BUN_CHAINABLE.md** - Chainable engine for dependency-based execution

## Quick Reference

**Project Types:**
1. Simple Bun Project → No web server
2. Basic Web Server → Native `serve()` routing
3. Full-Stack Server → ElysiaJS + React + type safety

**Common Tasks:**
- New project → @BUN_PROJECT_INIT.md
- Simple API → @BUN_BASIC_SERVER.md
- Full-stack app → @BUN_ELYSIA_SERVER.md
- Build for production → @BUN_BUILD_FULLSTACK.md
- Add database → @BUN_DATABASE.md
- Handle errors → @BUN_ERROR_HANDLING.md
- Type-safe events → @BUN_EVENT_EMITTER.md
- Sequential queue → @BUN_QUEUE.md
- Dependency chain → @BUN_CHAINABLE.md
