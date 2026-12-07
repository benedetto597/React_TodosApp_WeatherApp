# React TodosApp

![TypeScript](https://img.shields.io/badge/TypeScript-4.x-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-1.8-764ABC?logo=redux&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-8-E0234E?logo=nestjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-5.7-4479A1?logo=mysql&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A full-stack TypeScript task manager pairing a **React + Redux Toolkit** client with a layered **NestJS + TypeORM** REST API and a Dockerized **MySQL 5.7** database. The backend separates HTTP controllers, business services, DTO mappers, and TypeORM repositories, and exposes interactive **Swagger / OpenAPI** documentation.

> Early full-stack TypeScript project (April–May 2022). Although the repository (`React_TodosApp_WeatherApp`) was originally scoped for both a Todos app and an OpenWeatherMap Weather app—and briefly started on PostgreSQL—the implemented codebase delivers the **TodosApp** backed by **MySQL 5.7**.

## Overview

This repository demonstrates an end-to-end TypeScript monorepo (`frontend/` and `backend/`) with shared REST contracts and local database orchestration via Docker Compose:

- **Frontend (`frontend/`)**: Single-page React 18 application managed with Redux Toolkit slices and Axios async thunks, featuring reusable higher-order validation components (`withValidationInput`, `withValidationTextArea`) and a React `ErrorBoundary`.
- **Backend (`backend/`)**: Modular NestJS 8 API organized around a `TodosModule` (`Controller → Service → Repository + Mapper`), persisting UUID-keyed tasks through TypeORM with auto-synchronized schema and Swagger UI at `/api`.
- **Database (`docker-compose.yml`)**: Containerized MySQL 5.7.25 instance mounted to an external Docker volume (`mysql-volume`).

> **Scope note:** The planned WeatherApp / OpenWeatherMap module referenced in the repository name was never added; only the TodosApp frontend and backend are present in the codebase.

## Features

- **Full task CRUD**: Create, list, edit inline, toggle completion status, and delete tasks persisted in MySQL.
- **Redux Toolkit state sync**: Async Axios thunks (`fetchTodos`, `add`, `update`, `remove`) keep client state synchronized with the NestJS API.
- **Reusable form validation**: Higher-order components (`WithValidation`) validate title (4–50 characters) and description (4–255 characters) fields on blur, combined with submit-time checks in `TodoList`.
- **Error boundary**: Wraps the main `TodoList` view with a class-based `ErrorBoundary` fallback UI.
- **Layered NestJS backend**: Clean separation between `TodosController`, `TodosService`, `TodosRepository`, `TodoMapper`, `TodoDto`, and the `Todo` TypeORM entity.
- **Interactive API docs**: Auto-generated OpenAPI specification served via Swagger UI at `http://localhost:3000/api`, with CORS enabled for local frontend development.

## Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React 18 + Redux Toolkit)"]
        UI["TodoList & Task UI<br/>(WithValidation HOCs, ErrorBoundary)"]
        STORE["Redux Store & Thunks<br/>(todoListAPI.ts / Axios)"]
    end

    subgraph API["Backend (NestJS 8, port 3000)"]
        CTRL["TodosController & AppController<br/>(REST + CORS)"]
        SWAGGER["Swagger UI<br/>(/api)"]
        SVC["TodosService"]
        MAP["TodoMapper<br/>(TodoDto <-> Todo)"]
        REPO["TodosRepository<br/>(TypeORM 0.2)"]
    end

    DB[("MySQL 5.7<br/>(Docker: todosApp.todos)")]

    UI -->|dispatch / select| STORE
    STORE -->|"HTTP JSON<br/>(GET, POST, PATCH, DELETE)"| CTRL
    CTRL --- SWAGGER
    CTRL --> SVC
    SVC --> MAP
    SVC --> REPO
    REPO --> MAP
    REPO -->|"SQL (port 3306)"| DB
```

### API endpoints

Defined in `backend/src/app.controller.ts`, `backend/src/todos/todos.controller.ts`, and `backend/src/main.ts`:

| Method | Path | Handler | Behavior |
|---|---|---|---|
| `GET` | `/` | `AppController.getHello` | Returns `"Hello World!"` health response |
| `GET` | `/todos` | `TodosController.getAllTodos` | Lists all tasks as `TodoDto[]` |
| `POST` | `/todos` | `TodosController.newTodo` | Creates a task from JSON body (`title`, `description`, `completed`) and returns the saved `TodoDto` with generated UUID |
| `PATCH` | `/todos` | `TodosController.updateTodo` | Updates a task by `id` from the request body and returns the updated `TodoDto` |
| `DELETE` | `/todos/:id` | `TodosController.deleteTodo` | Deletes a task (reads `id` from the `TodoDto` request body; frontend sends `{ data: { id } }` to `/todos/:id`) |
| `GET` | `/api` | `SwaggerModule` | Interactive Swagger UI documentation |

### Data model (`todos` table)

Managed by TypeORM (`backend/src/todos/entities/todo.entity.ts`, `synchronize: true`):

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key (`PrimaryGeneratedColumn('uuid')`) |
| `title` | `varchar(50)` | Task title |
| `description` | `varchar(255)` | Task description |
| `completed` | `boolean` | Defaults to `false` |
| `createdAt` | `datetime` | Defaults to `NOW()` |
| `updatedAt` | `datetime` | Defaults to `NOW()`, updates on `CURRENT_TIMESTAMP` |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Redux Toolkit 1.8, React Redux, Axios, CSS Modules, Create React App (`react-scripts` 5) |
| Backend | NestJS 8, TypeScript, TypeORM 0.2, `mysql`, `class-validator`, `class-transformer`, Swagger (`@nestjs/swagger`) |
| Database | MySQL 5.7.25 (Docker Compose) |
| Testing | Jest 27, Supertest (`backend`), React Testing Library (`frontend`) |

## Getting started

### Prerequisites

- **Node.js** 16+ and **npm**
- **Docker** and **Docker Compose**

### 1. Start the MySQL database

Create the external Docker volume expected by `docker-compose.yml` and start the container from the repository root:

```bash
docker volume create --name=mysql-volume
docker-compose up -d
```

Optional: open a MySQL shell inside the container to verify connectivity or set the server timezone (matching the `-06:00` setting in `AppModule`):

```bash
docker-compose exec mysql mysql -u admin -p todosApp
# As root, to set global timezone:
# docker exec -it TodosApp mysql -u root -p -e "SET GLOBAL time_zone = '-6:00';"
```

### 2. Install and run the backend

```bash
cd backend
npm install
npm run start:dev
```

The API listens on `http://localhost:3000`, and Swagger UI is available at `http://localhost:3000/api`.

### 3. Install and run the frontend

Because NestJS listens on port `3000`, start the Create React App dev server on a separate port such as `3001`:

```bash
cd frontend
npm install
PORT=3001 npm start
```

On Windows PowerShell:

```powershell
cd frontend
npm install
$env:PORT=3001; npm start
```

Open `http://localhost:3001` in your browser.

## Configuration

The application currently uses local development defaults defined in `docker-compose.yml` and source files rather than `.env` files (replace placeholders with your own values before changing environments):

| Setting | Location | Purpose |
|---|---|---|
| `MYSQL_DATABASE` | `docker-compose.yml` | Database name (`todosApp`) |
| `MYSQL_USER` | `docker-compose.yml` | Application MySQL user (`<mysql-user>`) |
| `MYSQL_PASSWORD` | `docker-compose.yml` | Application MySQL password (`<mysql-password>`) |
| `MYSQL_ROOT_PASSWORD` | `docker-compose.yml` | Root password for the MySQL container (`<mysql-root-password>`) |
| TypeORM connection | `backend/src/app.module.ts` | Host (`localhost`), port (`3306`), credentials, `timezone: '-06:00'`, and `synchronize: true` |
| API port & Swagger | `backend/src/main.ts` | HTTP port (`3000`), CORS enabled, Swagger mounted at `/api` |
| API base URL | `frontend/src/utils/todoListAPI.ts` | Backend URL (`http://localhost:3000/todos`) used by Axios thunks |

## Testing

Backend tests use Jest and Supertest (`backend/package.json`):

```bash
cd backend
npm test          # runs app.controller.spec.ts and todos.e2e.spec.ts (requires running MySQL)
npm run test:e2e  # runs test/app.e2e-spec.ts
```

Frontend tests use React Scripts / Jest:

```bash
cd frontend
npm test
```

> **Note:** `backend/src/todos/todos.e2e.spec.ts` executes full CRUD requests against the configured MySQL database. `frontend/src/App.test.tsx` still contains the default Create React App starter assertion and has not been updated for `TodoList`.

## Project structure

```text
docker-compose.yml                  # MySQL 5.7.25 container and external volume config
backend/
  src/
    main.ts                         # NestJS bootstrap, CORS, Swagger UI (/api)
    app.module.ts                   # Root module and TypeORM MySQL configuration
    app.controller.ts               # Root health endpoint (GET /)
    todos/
      todos.module.ts               # Todos feature module wiring
      todos.controller.ts           # REST endpoints under /todos
      todos.service.ts              # Service layer coordinating repository and mapper
      dto/todo.dto.ts               # Todo DTO with Swagger and class-validator decorators
      entities/todo.entity.ts       # TypeORM entity for the todos table
      mapper/todos.mapper.ts        # Bidirectional Todo <-> TodoDto mapper
      repository/todo.repository.ts # TypeORM persistence wrapper
      todos.e2e.spec.ts             # End-to-end CRUD test for /todos
  test/app.e2e-spec.ts              # Root endpoint e2e test
frontend/
  src/
    App.tsx                         # Root component wrapping TodoList in ErrorBoundary
    app/store.ts                    # Redux Toolkit store configuration
    pages/TodoList.tsx              # Task creation form and task list view
    components/
      Task.tsx                      # Editable task card with complete/save/delete actions
      WithValidation.tsx            # Validation HOCs for inputs and textareas
      TitleInput.tsx                # Validated title input (4-50 chars)
      DescriptionInput.tsx          # Validated description textarea (4-255 chars)
      Errors.tsx                    # React ErrorBoundary fallback component
    utils/todoListAPI.ts            # Redux slice and Axios async thunks
    types/todo.ts                   # Shared frontend Todo TypeScript type
```

## Roadmap

- Externalize database credentials and the frontend API base URL into `.env` files using `@nestjs/config` (already installed) and `REACT_APP_API_URL`.
- Register a global NestJS `ValidationPipe` so `TodoDto` `class-validator` rules are enforced server-side, and update `DELETE /todos/:id` to read `@Param('id')` instead of a request body.
- Implement the originally planned WeatherApp module integrating the OpenWeatherMap API via an environment-supplied API key placeholder.
- Replace the default Create React App smoke test with component/slice tests and add a GitHub Actions CI workflow.

## License

[MIT](LICENSE) © 2022 Edgar Benedetto
