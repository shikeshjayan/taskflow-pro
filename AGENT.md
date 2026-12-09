# Project Rules & AI Agent Guidelines

## 1. Tech Stack & Architecture

- **Stack:** Node.js, Express, TypeScript, MongoDB (Mongoose), Zod, JWT.
- **Strict Layer Flow:** `Route -> Middleware (Auth/Validation) -> Controller -> Service -> Repository -> Model`.
  - **Routes:** Define endpoints, rate-limiters, auth middleware, and Zod validation only.
  - **Controllers:** Handle HTTP `req`/`res` and status codes only. Zero business logic or direct DB calls.
  - **Services:** All business logic, token handling, and error throwing live here.
  - **Repositories:** All Mongoose DB queries live here.

## 2. Security & Validation (Mandatory)

- **Input Validation:** Every `POST`, `PUT`, and `PATCH` endpoint MUST have a **Zod schema** middleware before reaching the controller. Never trust `req.body` or `req.params` raw types (prevents NoSQL injection).
- **Passwords & Emails:** Always normalize emails (`trim().toLowerCase()`). Enforce password `min(8)` and `max(72)` (bcrypt limit).
- **Authorization (IDOR Prevention):** Always verify resource ownership or workspace role permissions inside the Service layer before reading/modifying/deleting data.
- **Secrets:** Never hardcode secrets; validate required `.env` variables at server startup.

## 3. API Response & HTTP Status Standards

- **Consistent JSON Shape:**
  - Success: `{ "success": true, "data": ... }` (or `{ "success": true, "message": "..." }`)
  - Error: `{ "success": false, "message": "...", "errors": [...] }`
- **Status Codes:** `200` (OK), `201` (Created), `400` (Bad Request/Malformed JSON), `401` (Unauthenticated/Invalid Token), `403` (Forbidden/No Permission), `404` (Not Found), `409` (Duplicate/Conflict), `422` (Zod Validation Error), `429` (Rate Limit), `500` (Server Error).

## 4. Clean Code & Comments

- Write clean, modular TypeScript with explicit types (avoid `any`).
- **Comments:** Do NOT write obvious or noisy comments (e.g., `// save user`). Add minimal comments in **simple, plain English** ONLY to explain complex business rules or security checks.

## 5. Automated Postman Sync

- Whenever any route (`*Routes.ts`), controller (`*Controller.ts`), or Zod validation schema is created, updated, or deleted:
  - Automatically update `postman/collection.json` (Postman v2.1 format).
  - Group endpoints into folders by module, use `{{baseUrl}}` and `{{accessToken}}` Bearer auth on protected routes, and generate realistic sample JSON bodies matching the Zod schema.

## 6. AI Token & Execution Efficiency

- Do NOT rewrite entire files when making small edits; apply targeted changes only.
- Do NOT add conversational filler or explain basic concepts unless explicitly asked.

## 7. Self-Updating `AGENTS.md` Rule

- Whenever a major architectural change happens in this repository—such as:
  - Installing a new core dependency in `package.json` (e.g., Redis, Socket.io, Stripe, Multer, BullMQ)
  - Adding a new top-level directory or layer (e.g., `src/jobs`, `src/events`, `src/config`)
  - Changing global middlewares, error handlers, or auth mechanisms
- **Automatically update `AGENTS.md`** in the same task to document the new pattern, folder structure, or rule so future AI sessions stay 100% synced with the codebase.
- Keep updates concise and preserve the existing structure.
