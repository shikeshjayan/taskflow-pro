# TaskFlow Pro

**A full-stack Kanban project management app with multi-tenant workspaces, role-based access control, and optimistic drag-and-drop.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-ioredis-DC382D?logo=redis&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss&logoColor=white)

---

## Overview

TaskFlow Pro is a Trello-style project management tool built end to end in TypeScript. Teams create **workspaces**, invite **members**, group work into **boards**, organize boards into **Kanban lists**, and move **tasks** between lists with smooth drag-and-drop.

The backend is a hardened Express API with strict layer boundaries, Zod validation on every write, dual-token JWT authentication, and a Redis-backed cache plus rate limiter that degrades gracefully when Redis is unavailable. The frontend is a typed React SPA that talks to that API through one axios instance.

---

## Features

### Workspaces & Access Control
- **Multi-tenant workspaces** — every board, list, and task belongs to a workspace, and every read/write verifies membership server-side (IDOR protection lives in the service layer, not the UI).
- **Role-based access control** — workspace members are `Admin` or `Member`. Only an `Admin` can invite new members; the creator is automatically an `Admin` owner.
- **Email invitations** — add an existing account to a workspace by email with a chosen role.

### Boards, Lists & Tasks
- **Boards** scoped to a workspace, with title, description, and background color.
- **Kanban lists** with persisted ordering; reordering one list renumbers the whole board atomically.
- **Tasks** with title, description, `Low | Medium | High | Urgent` priority, due date, labels, and multiple assignees.
- **Cross-list task moves** — dropping a task into another column updates both its list and position in a single request.
- **Cascading deletes** — deleting a list removes its tasks and repositions the remaining lists, and deleting a board removes its lists *and* their tasks.

### Kanban UX
- **Optimistic drag-and-drop** with `@dnd-kit` — the UI moves immediately, the API call follows, and the previous state is restored if the request fails.
- **Board header filters** — narrow tasks by priority, assignee, and free-text search.
- **Loading, empty, and error states** for every async view — skeletons on first paint, friendly empty boards, inline errors on failed mutations.
- **Protected routes** — unauthenticated users are redirected to `/login`; sessions are re-hydrated silently on reload via the refresh cookie.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript (strict), Vite 6, Tailwind CSS 3.4, Zustand 5, axios, `@dnd-kit`, react-router-dom 7, lucide-react |
| **Backend** | Node.js 20, Express 5, TypeScript, Zod 4, JSON Web Tokens, bcryptjs, cookie-parser, CORS |
| **Data** | MongoDB 7 + Mongoose 9, Redis 7 (ioredis) |
| **Tooling** | npm, Postman collection, Git |

---

## Architecture

### Request lifecycle

```
Browser — React 19 SPA (Vite dev server on :5173)
   │  axios  ·  Authorization: Bearer <accessToken>  ·  withCredentials (refresh cookie)
   │  /api/* proxied to :5000
   ▼
Express :5000
   ├── cors (CLIENT_URL, credentials)
   ├── apiRateLimiter ──► Redis (fail-open)
   ├── auth middleware (JWT verification)
   ▼
Routes → Controllers → Services → Repositories → Models (Mongoose)
                    │            │
                    │            ├── Redis cache-aside (board lists / tasks)
                    │            └── cascade deletes across collections
                    ▼
                MongoDB 7
```

### Strict backend layering

| Layer | Responsibility |
| :--- | :--- |
| **Routes** | Endpoint definitions, auth middleware, rate limiters, Zod schemas only. |
| **Controllers** | HTTP `req` / `res`, status codes, response envelope. No business logic, no DB access. |
| **Services** | Business rules, authorization checks, token handling, cache invalidation, errors (`AppError`). |
| **Repositories** | Every Mongoose query — the only layer that touches models. |
| **Models** | Schemas, indexes, and types for `User`, `Workspace`, `Board`, `List`, `Task`. |

The frontend mirrors that discipline: typed API services per resource, Zustand stores for auth and board state, and presentational components grouped under `components/board`, `components/task`, `components/workspace`, and `components/ui`.

### Security

- **Dual-token auth.** A 15-minute access JWT is sent as `Authorization: Bearer`. A 7-day refresh JWT lives in an `httpOnly`, `sameSite=strict` cookie (marked `Secure` in production).
- **Refresh-token rotation with reuse detection.** Only a SHA-256 hash of the current refresh token is stored on the user. Every refresh issues a new pair; presenting an old token clears the stored hash and forces re-login.
- **Single-flight refresh in the client.** Concurrent `401`s share one `/api/auth/refresh` call, retry once, then log out and redirect to `/login`.
- **Input validation.** Every `POST`/`PATCH` body passes a Zod schema; validation failures return `422` with `errors[{ path, message }]`.
- **No secret leakage.** Access tokens are never persisted to `localStorage`; server errors never echo database internals.
- **Rate limiting.** `15 req/min` on `/api/auth` and `100 req/min` on the rest of `/api`, keyed per user (or per IP when anonymous), returning `429` plus `Retry-After`.

### Performance

- **Cache-aside reads.** Board lists and board tasks are cached in Redis with a 300-second TTL under `board:<id>:lists` and `board:<id>:tasks`.
- **Targeted invalidation.** Any list or task mutation invalidates the affected board's keys, so the next read repopulates fresh data.
- **Fail-open degradation.** Every Redis call is wrapped — if Redis is down, requests still succeed (just uncached and unlimited) instead of failing closed.
- **Indexed queries.** Indexes on `members.user` (workspace lookup) plus `board`, `list + position`, and `board + position` compound indexes keep board loading and reordering cheap.

---

## API Summary

Base URL: `http://localhost:5000/api` (the Vite dev server proxies `/api` there too).

Every response uses one envelope:

```jsonc
// success
{ "success": true, "data": { /* ... */ } }
// error
{ "success": false, "message": "Validation failed", "errors": [{ "path": "title", "message": "..." }] }
```

Protected endpoints require `Authorization: Bearer <accessToken>`.

### Auth

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create an account; returns the user + access token and sets the refresh cookie. |
| `POST` | `/api/auth/login` | Authenticate; returns the user + access token and sets the refresh cookie. |
| `POST` | `/api/auth/refresh` | Rotate the refresh cookie and issue a new access token. |
| `POST` | `/api/auth/logout` | Revoke the stored refresh hash and clear the cookie. |
| `GET` | `/api/auth/me` | Current authenticated user. |

### Workspaces

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/workspaces` | Workspaces the current user belongs to. |
| `POST` | `/api/workspaces` | Create a workspace (creator becomes `Admin`). |
| `POST` | `/api/workspaces/:id/invite` | `Admin` only — add an existing user by email, optionally as `Admin`. |

### Boards

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/boards/workspace/:workspaceId` | Boards in a workspace (membership required). |
| `POST` | `/api/boards` | Create a board. |
| `GET` | `/api/boards/:id` | Single board. |
| `PATCH` | `/api/boards/:id` | Update title / description / background. |
| `DELETE` | `/api/boards/:id` | Delete the board, its lists, and their tasks; invalidates cache. |

### Lists

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/lists/board/:boardId` | Board's lists in order (cached). |
| `POST` | `/api/lists` | Append a list to a board. |
| `PATCH` | `/api/lists/reorder` | Persist a new order for every list on the board. |
| `PATCH` | `/api/lists/:id` | Rename a list. |
| `DELETE` | `/api/lists/:id` | Delete a list + its tasks and renumber the leftovers. |

### Tasks

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/tasks/board/:boardId` | Board's tasks (cached). |
| `POST` | `/api/tasks` | Create a task in a list. |
| `GET` | `/api/tasks/:id` | Single task. |
| `PATCH` | `/api/tasks/:id` | Update fields (title, priority, due date, labels, assignees, …). |
| `PATCH` | `/api/tasks/:id/move` | Move to another list and/or position. |
| `DELETE` | `/api/tasks/:id` | Delete a task. |

A ready-to-run Postman collection lives in [`postman/collection.json`](postman/collection.json); its login/register requests store the access token in `{{accessToken}}`.

---

## Quick Start

### Prerequisites

- Node.js 20+ and npm
- MongoDB 7 (a local install, a container, or a free MongoDB Atlas cluster)
- Redis 7 (optional — caching and rate limiting degrade gracefully without it)

### 1. Backend

```bash
cd server
cp .env.example .env     # set MONGO_URI, JWT_SECRET, JWT_REFRESH_SECRET, ...
npm install
npm run dev              # nodemon + tsx on http://localhost:5000
```

Sanity check: `GET http://localhost:5000/` returns `TaskFlow API is running with TypeScript!`

### 2. Frontend

```bash
cd client
npm install
npm run dev              # Vite on http://localhost:5173
```

Open **http://localhost:5173**, register an account, and create your first workspace.

`axiosInstance` defaults to `http://localhost:5000/api`, and the API's CORS policy allows `http://localhost:5173`, so the two dev servers work together with no extra configuration.

> **Cookie note:** the refresh cookie is marked `Secure` when `NODE_ENV=production`, which browsers reject over plain `http`. Keep `NODE_ENV=development` for local work, and serve the app over HTTPS if you ever run a production build.

---

## Environment Variables

### Server (`server/.env`)

| Variable | Example | Required |
| :--- | :--- | :--- |
| `PORT` | `5000` | No (defaults to `5000`) |
| `NODE_ENV` | `development` | No |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/taskflow` | Yes |
| `REDIS_URL` | `redis://127.0.0.1:6379` | No (Redis is fail-open) |
| `JWT_SECRET` | `openssl rand -hex 32` | **Yes** — server exits without it |
| `JWT_REFRESH_SECRET` | `openssl rand -hex 32` | **Yes** — server exits without it |
| `CLIENT_URL` | `http://localhost:5173` | No (CORS default) |

### Client (`client/.env`)

| Variable | Example | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api` | axios base URL (this is also the default in code). |

---

## Project Structure

```
taskflow-pro/
├── README.md
│
├── client/                   # React 19 + Vite SPA
│   ├── .env.example
│   └── src/
│       ├── api/              # axios instance + typed resource services
│       ├── components/       # ui primitives, layout, board, task, workspace
│       ├── hooks/            # useAuthBootstrap
│       ├── pages/            # Login, Register, Dashboard, Board
│       ├── store/            # Zustand: authStore, boardStore
│       ├── types/            # shared API/models types (no `any`)
│       └── utils/
│
└── server/                   # Express 5 + MongoDB + Redis API
    ├── .env.example
    └── src/
        ├── config/           # db (Mongoose), redis (cache-aside helpers)
        ├── controllers/      # HTTP boundary
        ├── middleware/       # auth guard, Redis rate limiters
        ├── models/           # User, Workspace, Board, List, Task
        ├── repositories/     # all Mongoose queries
        ├── routes/           # endpoints + Zod validation wiring
        ├── services/         # business rules, authorization, cascades
        ├── utills/           # AppError, token generation
        └── validators/       # Zod schemas for board/list/task/workspace
```

---

## npm Scripts

| Location | Command | Description |
| :--- | :--- | :--- |
| `server` | `npm run dev` | Nodemon dev server |
| `server` | `npm run build` | Compile TypeScript to `dist/` |
| `server` | `npm start` | Run the compiled server |
| `server` | `npm run postman:sync` | Regenerate `postman/collection.json` from the routes |
| `client` | `npm run dev` | Vite dev server with `/api` proxy |
| `client` | `npm run build` | Type-check (`tsc -b`) and bundle to `dist/` |
| `client` | `npm run preview` | Preview the production bundle |

---

## Design Decisions Worth Noting

- **Authorization in the service layer** — every mutation re-checks workspace membership (and admin role where required) before touching data, so a valid token is never enough on its own.
- **Uniform API envelope + status codes** — `200/201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`, always shaped the same way, which keeps the typed client thin.
- **Optimistic UI with rollback** — dragging feels instant, but a failed `PATCH` restores the store snapshot and surfaces an error.
- **Graceful degradation** — Redis downtime costs caching and rate limiting, not availability.
- **Hierarchical indexes** — list and task ordering queries are covered by compound indexes rather than in-memory sorts.

---

## Known Limitations

- No WebSocket/real-time sync yet — the client is REST-only (the architecture leaves room for it).
- Invitations require an existing account; there is no email delivery flow.
- Comments, attachments, and an activity feed are not implemented.
- No automated test suite yet; the Postman collection covers the main flows manually.
