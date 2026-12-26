# React TodosApp

![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2-764ABC?logo=redux&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/live-demo-2ea44f)](https://todos-nest-demo.vercel.app)

🔗 **Live demo:** https://todos-nest-demo.vercel.app

![Todos app public demo with sample tasks](docs/assets/demo.jpg)

A full-stack TypeScript task manager pairing a **React 18 + Redux Toolkit** SPA with a layered **NestJS + TypeORM** REST API backed by **PostgreSQL** (Neon in production, Docker Postgres 17 locally). Configured as a single **Vercel** project serving static frontend assets alongside one NestJS serverless function under `/api`.

> **Public demo note:** When `DEMO_MODE=true` is enabled, task data is shared across visitors, tasks expire automatically (sample tasks are restored), and total rows are capped. Do not enter personal or sensitive information.

## Overview

This repository organizes both client and server in one monorepo deployable as a single Vercel project from the repository root:

- **Frontend (`frontend/`)**: Responsive React 18 + Redux Toolkit SPA using Axios thunks targeting `/api` by default (`REACT_APP_API_URL` override supported), with form validation HOCs (`TitleInput`, `DescriptionInput`), cold-start loading state, non-crashing API error banner, and a React `ErrorBoundary`.
- **Backend (`backend/`)**: Modular NestJS 12 (native ESM) API (`TodosModule`: `Controller -> Service -> Repository + Mapper`) using TypeORM 0.3 and `pg`, schema managed via versioned migrations executed on bootstrap with PostgreSQL transaction advisory locks, shared app bootstrap (`app.factory.ts`) reused by both local dev (`main.ts`) and serverless execution (`serverless.ts`), global `ValidationPipe`, and optional public demo safety guards.
- **Serverless Entry (`api/index.js`)**: Thin CommonJS Vercel Function delegating all `/api/*` traffic (via `vercel.json` rewrite) to the compiled ESM NestJS serverless handler (`backend/dist/serverless.js`) via dynamic `import()` with cached per-instance initialization.
- **Database (`docker-compose.yml` / Neon)**: PostgreSQL 17 with SSL automatically enabled for remote hosts (`rejectUnauthorized: true`) and disabled for local hosts (`localhost` / `127.0.0.1`).

> **Scope note:** Although the repository is named `React_TodosApp_WeatherApp`, only the TodosApp frontend and backend are implemented.

## Features

- **Full task CRUD**: Create, list, edit inline, toggle completion status, and delete tasks persisted in PostgreSQL with UUID primary keys and `timestamptz` timestamps.
- **Strict server-side validation**: Global `ValidationPipe` (`whitelist: true`, `transform: true` without implicit type conversion), separate `CreateTodoDto` / `UpdateTodoDto`, `ParseUUIDPipe` on `DELETE /api/todos/:id`, and `404` responses for unknown IDs.
- **Public demo safety (`DEMO_MODE=true`)**: Automatically expires tasks older than `DEMO_TTL_HOURS`, re-inserts synthetic English seed tasks when none remain (so edits to samples are reverted), and enforces a `MAX_TODOS` cap by evicting the oldest non-seed rows.
- **Single-project Vercel deploy**: Static Vite output (`frontend/build`) plus one cached NestJS serverless function (`api/index.js`) routed via `/api/(.*) -> /api/index`.
- **Responsive UI**: Works cleanly down to `375px` mobile viewports with a self-contained CSS gradient background, loading/error states, and a visible public demo notice.
- **Interactive API docs**: Auto-generated OpenAPI documentation served via Swagger UI at `/api/docs` in local development (omitted on Vercel serverless to keep bundles lean and reliable).

## Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React 18 + Redux Toolkit)"]
        UI["TodoList & Task UI<br/>(Validation HOCs, Loading & Error UI)"]
        STORE["Redux Store & Thunks<br/>(todoListAPI.ts / Axios -> /api)"]
    end

    subgraph Vercel["Vercel Project (Repo Root)"]
        STATIC["Static Assets<br/>(frontend/build)"]
        EDGE["Rewrite /api/(.*) -> /api/index"]
        FN["api/index.js<br/>(CommonJS Entry -> ESM import)"]
    end

    subgraph API["Backend (NestJS 12 ESM, prefix /api)"]
        FACTORY["app.factory.ts + serverless.ts<br/>(Cached Init, Global ValidationPipe)"]
        CTRL["AppController & TodosController"]
        SVC["TodosService<br/>(CRUD + DEMO_MODE Safety)"]
        REPO["TodosRepository & TodoMapper<br/>(TypeORM 0.3 + pg, pool max 3)"]
    end

    DB[("PostgreSQL 17 / Neon<br/>(todos table)")]

    UI -->|dispatch / select| STORE
    STATIC --> UI
    STORE -->|"HTTP JSON (/api/*)"| EDGE
    EDGE --> FN
    FN --> FACTORY
    FACTORY --> CTRL
    CTRL --> SVC
    SVC --> REPO
    REPO -->|"SQL (SSL on remote)"| DB
```

### API endpoints

All routes share the global `/api` prefix:

| Method | Path | Handler | Status / Behavior |
|---|---|---|---|
| `GET` | `/api/health` | `AppController.getHealth` | `200` — Returns `{"status":"ok"}` |
| `GET` | `/api` | `AppController.getHello` | `200` — Returns `"Hello World!"` |
| `GET` | `/api/todos` | `TodosController.getAllTodos` | `200` — Lists tasks as `TodoDto[]` (in `DEMO_MODE=true`, expires old rows and re-seeds if no sample rows remain) |
| `POST` | `/api/todos` | `TodosController.newTodo` | `201` — Creates a task (`title` 4–50 chars, `description` 4–255 chars, optional boolean `completed`; ignores client `id`/`createdAt`/`updatedAt`/`isSeed`) |
| `PATCH` | `/api/todos` | `TodosController.updateTodo` | `200` / `404` — Updates a task by UUID `id` with optional `title`, `description`, `completed` |
| `DELETE` | `/api/todos/:id` | `TodosController.deleteTodo` | `200` / `400` / `404` — Deletes a task by UUID path parameter (`ParseUUIDPipe`) |
| `GET` | `/api/docs` | `SwaggerModule` | `200` — Swagger UI (local/non-Vercel environments) |

### Data model (`todos` table)

Managed by TypeORM migrations in `backend/src/migrations/` (run automatically during app bootstrap under a PostgreSQL `pg_advisory_xact_lock` unless `DB_MIGRATE=false`; `synchronize` is disabled by default and only enabled when `DB_SYNC=true`):

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key, generated via `gen_random_uuid()` / `crypto.randomUUID()` (no extensions required on fresh Postgres 13+) |
| `title` | `varchar(50)` | Required, 4–50 characters |
| `description` | `varchar(255)` | Required, 4–255 characters |
| `completed` | `boolean` | Defaults to `false` |
| `isSeed` | `boolean` | Defaults to `false`; internal flag for demo seed rows (not client-settable, omitted from API responses) |
| `createdAt` | `timestamptz` | Auto-populated via `@CreateDateColumn` |
| `updatedAt` | `timestamptz` | Auto-updated via `@UpdateDateColumn` |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript 6.0, Redux Toolkit 2, React Redux 9, Axios, CSS Modules, Vite 8 |
| Backend | NestJS 12 (ESM), TypeScript 6.0, TypeORM 0.3, `pg`, `@nestjs/config`, `class-validator`, `class-transformer`, `@nestjs/swagger` |
| Database | PostgreSQL 17 (Docker Compose locally, Neon Postgres in production) |
| Deployment | Vercel (static Vite build + single Node.js 22 serverless function via `api/index.js`) |
| Testing | Vitest + Testing Library (frontend screen tests), Vitest + SWC (database-free backend unit tests and PostgreSQL e2e tests) |
| CI | GitHub Actions (`.github/workflows/ci.yml` — backend and frontend checks on `main` and pull requests) |

## Getting started

### Prerequisites

- **Node.js** 22.12+ and **npm**
- **Docker** and **Docker Compose** (for local PostgreSQL)

### 1. Start PostgreSQL locally

Set a local `POSTGRES_PASSWORD` and start the Postgres 17 container from the repository root:

```bash
POSTGRES_PASSWORD=localdev docker compose up -d
```

On Windows PowerShell:

```powershell
$env:POSTGRES_PASSWORD="localdev"; docker compose up -d
```

### 2. Configure environment variables

Copy `.env.example` to `backend/.env` (or root `.env`) and point `DATABASE_URL` at your local Postgres container:

```bash
cp .env.example backend/.env
```

Example local `backend/.env`:

```env
DATABASE_URL=postgresql://todos_user:localdev@localhost:5432/todos_app
DB_SYNC=false
DB_MIGRATE=true
DEMO_MODE=true
MAX_TODOS=50
DEMO_TTL_HOURS=24
```

### 3. Install and run the backend

```bash
cd backend
npm ci
npm run start:dev
```

The API listens on `http://localhost:3000/api`, health check at `http://localhost:3000/api/health`, and Swagger UI at `http://localhost:3000/api/docs`.

### 4. Install and run the frontend

`frontend/vite.config.ts` serves the app on port `3001` and proxies `/api/*` requests to `http://localhost:3000` during development:

```bash
cd frontend
npm ci
npm run dev
```

(`npm start` is an alias for `vite`.) Open `http://localhost:3001` in your browser.

### 5. Deploy to Vercel

1. Create a PostgreSQL database (for example on [Neon](https://neon.tech)) and copy its connection string.
2. Import this repository into Vercel with the **repository root** as the project root (`vercel.json` configures install, build, `frontend/build` output, and `/api/(.*) -> /api/index` rewrite).
3. Configure environment variables in Vercel Project Settings:
   - `DATABASE_URL` (your Neon connection string with `?sslmode=require`)
   - `DEMO_MODE=true`
   - `MAX_TODOS=50`
   - `DEMO_TTL_HOURS=24`
   - `DB_SYNC=false` (default; schema changes are applied via migrations on bootstrap)
   - `DB_MIGRATE=true` (default; set to `false` to skip running pending migrations on bootstrap)

## Configuration

| Variable | Default | Scope | Purpose |
|---|---|---|---|
| `DATABASE_URL` | *(required)* | Backend | PostgreSQL connection URI; SSL is enabled (`rejectUnauthorized: true`) for remote hosts and disabled for `localhost`/`127.0.0.1` |
| `DB_SYNC` | `false` | Backend | Enables TypeORM `synchronize` only when explicitly set to `true` (default off; schema is managed via migrations) |
| `DB_MIGRATE` | `true` | Backend | Runs pending TypeORM migrations on app bootstrap inside a `pg_advisory_xact_lock` transaction (set to `false` to skip) |
| `TEST_DATABASE_URL` | *(required for e2e)* | Backend tests | Local throwaway PostgreSQL URI (`localhost`/`127.0.0.1`) used by e2e tests (the suite resets the `public` schema) |
| `DEMO_MODE` | `false` | Backend | Enables public demo expiration, empty-table seeding, and row capping when set to `true` |
| `DEMO_TTL_HOURS` | `24` | Backend | Age threshold (hours) after which tasks are deleted during listing when `DEMO_MODE=true` |
| `MAX_TODOS` | `50` | Backend | Maximum total rows allowed when `DEMO_MODE=true`; creating beyond this cap evicts oldest non-seed rows |
| `PORT` | `3000` (backend) | Local dev | HTTP port for NestJS (`3000`); the Vite dev server listens on `3001` via `frontend/vite.config.ts` |
| `REACT_APP_API_URL` | `/api` | Frontend | Optional override for the API base URL at build time (read via `import.meta.env`; `VITE_`-prefixed variables are also supported) |
| `POSTGRES_PASSWORD` | *(required for Compose)* | Docker | Required password for the local Postgres 17 container (`POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PORT` are optional) |

## Testing

Frontend screen tests run with Vitest and Testing Library (jsdom):

```bash
npm test --prefix frontend
npm run typecheck --prefix frontend
```

Backend unit tests run without a database:

```bash
npm test --prefix backend
```

Backend e2e tests **drop and recreate the `public` schema**, so give them a separate throwaway database through `TEST_DATABASE_URL` (only `localhost` / `127.0.0.1` is accepted). Never point it at your development database:

```bash
docker exec todos-postgres createdb -U todos_user todos_test
TEST_DATABASE_URL=postgresql://todos_user:$POSTGRES_PASSWORD@localhost:5432/todos_test npm run test:e2e --prefix backend
```

On Windows PowerShell:

```powershell
docker exec todos-postgres createdb -U todos_user todos_test
$env:TEST_DATABASE_URL="postgresql://todos_user:$($env:POSTGRES_PASSWORD)@localhost:5432/todos_test"; npm run test:e2e --prefix backend
```

Typecheck, lint, and build verification:

```bash
npm run typecheck --prefix backend
npm run lint --prefix backend
npm run build --prefix backend
npm run build --prefix frontend
```

GitHub Actions (`.github/workflows/ci.yml`) runs backend and frontend verification automatically on pushes to `main` and pull requests.

## Project structure

```text
.github/
  workflows/
    ci.yml                            # GitHub Actions CI for backend and frontend
api/
  index.js                            # Vercel CommonJS serverless entry -> dynamic import of backend/dist/serverless.js
backend/
  src/
    app.factory.ts                    # Shared NestJS + Express app factory (prefix /api, ValidationPipe, Swagger)
    main.ts                           # Local HTTP server entrypoint (port 3000)
    serverless.ts                     # Cached serverless handler for Vercel
    app.module.ts                     # ConfigModule + TypeORM 0.3 setup with host-aware SSL & locked bootstrap migrations
    app.controller.ts                 # GET /api and GET /api/health
    app.controller.spec.ts            # Unit tests for AppController and SSL resolution
    migrations/
      1700000000000-InitialTodosSchema.ts # Idempotent baseline schema migration matching production todos table
      index.ts                        # Explicit migration class registry (bundled by Vercel)
      run-migrations.ts               # Transaction-scoped pg_advisory_xact_lock migration runner
    todos/
      todos.module.ts                 # Todos feature module
      todos.controller.ts             # REST endpoints under /api/todos
      todos.service.ts                # Business logic + DEMO_MODE expiry, seeding, and cap enforcement
      todos.service.spec.ts           # Database-free unit tests for TodosService
      dto/
        create-todo.dto.ts            # Validation DTO for POST /api/todos
        update-todo.dto.ts            # Validation DTO for PATCH /api/todos
        todo.dto.ts                   # Response DTO
      entities/todo.entity.ts         # PostgreSQL TypeORM entity (uuid, timestamptz, isSeed)
      mapper/todos.mapper.ts          # CreateTodoDto / Todo <-> TodoDto mapper
      repository/todo.repository.ts   # TypeORM 0.3 queries and demo cleanup helpers
  vitest.config.ts                    # Vitest + SWC config for unit tests
  vitest.e2e.config.ts                # Vitest + SWC config for sequential e2e tests
  eslint.config.mjs                   # ESLint flat config for src and test
frontend/
  index.html                          # Vite HTML entry point (links /kit/demo-kit.css)
  vite.config.ts                      # Vite + Vitest config (port 3001, /api proxy, build output)
  src/
    App.tsx                           # Root component with ErrorBoundary
    screen.test.tsx                   # Vitest + Testing Library screen tests
    setupTests.ts                     # jest-dom/vitest matchers and RTL cleanup
    pages/TodoList.tsx                # Public demo notice, loading/error banner, form, and task list
    components/
      Task.tsx                        # Editable task card with inline validation and save/delete actions
      WithValidation.tsx              # Validation HOCs for inputs and textareas
      TitleInput.tsx                  # Validated title input (4-50 chars)
      DescriptionInput.tsx            # Validated description textarea (4-255 chars)
      Errors.tsx                      # React ErrorBoundary fallback
    styles/TodoList.module.css        # Responsive styles (375px+) with CSS gradient background
    utils/todoListAPI.ts              # Redux slice and Axios thunks targeting /api
docker-compose.yml                    # Local PostgreSQL 17 container with named volume
vercel.json                           # Single-project Vercel build, output, and /api rewrite config
.vercelignore                         # Excludes local dependencies, build artifacts, and .env files
.env.example                          # Environment variable template
package.json                          # Root metadata pinning Node 22.x (CommonJS)
```

## Roadmap

- Add rate limiting (`@nestjs/throttler`) and optional authentication for private workspaces.
- Implement the originally planned WeatherApp module with an environment-configured weather API key.

## License

[MIT](LICENSE) © 2022 Edgar Benedetto
