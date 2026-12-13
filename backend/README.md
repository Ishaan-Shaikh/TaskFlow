# TaskFlow API

Express REST API for the TaskFlow task manager, backed by PostgreSQL with JWT
authentication, per-user task ownership, and admin-only account management.

**Current checkpoint: Module 5 — Deployment and handoff.** The API is ready for
Render, with a Blueprint, boot-time migrations, a production smoke test, and an
admin-promotion CLI. Deployment steps live in
[`../DEPLOYMENT.md`](../DEPLOYMENT.md).

## Run locally

Requirements: Node.js 18+ and either Docker or a PostgreSQL 14+ server.

### 1. Start PostgreSQL

From the project root:

```bash
docker compose up -d db
```

This starts PostgreSQL 16 on **port 5433** with the `taskflow` user, password,
and database. The connection string is:

```text
postgres://taskflow:taskflow@localhost:5433/taskflow
```

If you prefer an existing PostgreSQL server, create a database and update
`DATABASE_URL` in `backend/.env`.

### 2. Install, migrate, and seed

```bash
cd backend
npm install
cp .env.example .env
npm run db:setup
npm run dev
```

`db:setup` applies all migrations (creating the users table, demo accounts, and
task ownership) and seeds tasks owned by the demo member. The API starts at
<http://localhost:4000>. Verify it with:

```bash
curl http://localhost:4000/api/health
```

The health response includes the database status:

```json
{
  "status": "ok",
  "service": "taskflow-api",
  "environment": "development",
  "database": { "status": "up", "engine": "postgres" },
  "uptime": 12,
  "timestamp": "2026-12-14T00:00:00.000Z"
}
```

Production-style start:

```bash
npm start
```

## Demo accounts

Seeded by migration `002_create_users.sql`:

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| Member | Alex Morgan | `alex@taskflow.dev` | `Password123!` |
| Admin | Avery Stone | `admin@taskflow.dev` | `Admin12345!` |

Alex owns the 12 demo tasks. Delete or change them freely; `npm run db:reset`
restores the task list.

## Database commands

| Command | Purpose |
| --- | --- |
| `npm run db:migrate` | Apply pending SQL migrations |
| `npm run db:seed` | Insert demo tasks (idempotent, fixed UUIDs) |
| `npm run db:reset` | Truncate tasks and re-seed them (accounts stay) |
| `npm run db:setup` | Migrate + seed |
| `npm run db:promote -- user@example.com` | Promote an existing account to admin |
| `npm run smoke` | Smoke-test a running API (health, CORS, auth, admin) |

Migrations live in `database/migrations/` and are tracked in the
`schema_migrations` table. Each file runs once inside a transaction, guarded by a
PostgreSQL advisory lock so concurrent instances cannot double-apply a file. Add
new files as `004_...sql`, `005_...sql`, and so on.

For Render deployments, set `DB_AUTO_MIGRATE=true` (and optionally
`DB_AUTO_SEED=true`) to apply migrations and the demo task seed when the service
boots. Both default to `false` for local development.

The seed uses the application's local date (`YYYY-MM-DD`) so “today”, “upcoming”,
and overdue counts match the UI. Set `TZ` on the API service if you need a
specific calendar timezone in production.

## API endpoints

Base path: `/api`

### Public

| Method | Endpoint | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/` | `200` | API metadata |
| `GET` | `/health` | `200`/`503` | Readiness check, including PostgreSQL |
| `POST` | `/auth/register` | `201` | Create an account, return user + token |
| `POST` | `/auth/login` | `200` | Sign in, return user + token |

### Authenticated (`Authorization: Bearer <token>`)

| Method | Endpoint | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/auth/me` | `200` | Current profile |
| `GET` | `/tasks` | `200` | List/filter/sort/paginate own tasks |
| `POST` | `/tasks` | `201` | Create a task owned by the current user |
| `GET` | `/tasks/stats` | `200` | Dashboard totals for the current user |
| `GET` | `/tasks/:id` | `200` | Get one owned task |
| `PATCH` | `/tasks/:id` | `200` | Partially update an owned task |
| `DELETE` | `/tasks/:id` | `204` | Delete an owned task |

`/tasks/stats` is registered before `/:id` so it is never treated as an id.
Task queries always include the authenticated owner; another user's task id
returns `404 TASK_NOT_FOUND`.

### Admin only (`role = "admin"`)

| Method | Endpoint | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/admin/stats` | `200` | Platform-wide user and task statistics |
| `GET` | `/admin/users` | `200` | List users with task totals |
| `PATCH` | `/admin/users/:id/role` | `200` | Promote or demote an account |
| `DELETE` | `/admin/users/:id` | `204` | Delete an account and its tasks |

Admin routes are protected by both authentication and an `admin` role check.
Admins cannot change or delete their own account, and the API refuses to demote
or delete the last remaining admin.

## Authentication

### Register

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jordan Lee","email":"jordan@example.com","password":"Password123!"}'
```

- `name` — required, 2–80 characters, trimmed.
- `email` — required, valid address, stored lowercase, unique.
- `password` — required, 8–72 characters, at least one letter and one number.

Response (`201`):

```json
{
  "data": {
    "user": {
      "id": "…",
      "name": "Jordan Lee",
      "email": "jordan@example.com",
      "role": "member",
      "createdAt": "2026-12-14T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIs…"
  }
}
```

### Sign in

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@taskflow.dev","password":"Password123!"}'
```

Returns the same `{ user, token }` shape. Invalid credentials return
`401 INVALID_CREDENTIALS` with a generic message. New accounts always start as
`member`.

### Use the token

```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@taskflow.dev","password":"Password123!"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).data.token")

curl http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

Tokens are signed with HS256, expire after `JWT_EXPIRES_IN` (default `7d`), and
carry `sub` (user id), `name`, `email`, and `role`. The API verifies the token
on every request and reloads the user, so role changes apply immediately.

## Task fields

```json
{
  "title": "Build the task filters",
  "description": "Add priority and category filtering.",
  "status": "todo",
  "priority": "high",
  "category": "Development",
  "dueDate": "2026-12-18"
}
```

- `title` — required, 1–120 characters, trimmed.
- `description` — optional, up to 1000 characters.
- `status` — `todo`, `in-progress`, or `done`; defaults to `todo`.
- `priority` — `low`, `medium`, or `high`; defaults to `medium`.
- `category` — `Design`, `Development`, `Marketing`, `Research`, or `Personal`.
- `dueDate` — optional `YYYY-MM-DD` date or `null`.

Unknown fields are rejected. `PATCH` accepts any subset of the fields but requires
at least one field. Moving a task to `done` sets `completedAt`; reopening it
clears `completedAt`.

## List query parameters

| Parameter | Values | Default |
| --- | --- | --- |
| `scope` | `all`, `today`, `upcoming`, `completed` | `all` |
| `search` | text (title, description, category) | — |
| `status` | `todo`, `in-progress`, `done` | — |
| `priority` | `low`, `medium`, `high` | — |
| `category` | one of the five categories | — |
| `sort` | `due-asc`, `due-desc`, `priority`, `newest`, `oldest` | `due-asc` |
| `limit` | `1`–`100` | `50` |
| `offset` | `0+` | `0` |

Example:

```bash
curl "http://localhost:4000/api/tasks?scope=upcoming&priority=high&sort=priority&limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

## Task response shapes

List:

```json
{
  "data": [],
  "meta": {
    "total": 12,
    "count": 12,
    "limit": 50,
    "offset": 0,
    "hasMore": false,
    "filters": {
      "scope": "all",
      "search": "",
      "status": null,
      "priority": null,
      "category": null,
      "sort": "due-asc"
    }
  }
}
```

Single task:

```json
{
  "data": {
    "id": "…",
    "title": "…",
    "description": "…",
    "status": "todo",
    "priority": "high",
    "category": "Development",
    "dueDate": "2026-12-18",
    "completedAt": null,
    "createdAt": "2026-12-14T00:00:00.000Z",
    "updatedAt": "2026-12-14T00:00:00.000Z"
  }
}
```

Stats:

```json
{
  "data": {
    "total": 12,
    "todo": 6,
    "inProgress": 3,
    "done": 3,
    "overdue": 1,
    "dueToday": 1,
    "active": 9,
    "completionRate": 25
  }
}
```

## Admin endpoints

### List users

```bash
curl "http://localhost:4000/api/admin/users?search=alex&role=member&limit=20" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

Query parameters: `search` (name or email, up to 100 characters), `role`
(`member` or `admin`), `limit` (`1`–`100`, default `20`), `offset` (default `0`).

```json
{
  "data": [
    {
      "id": "…",
      "name": "Alex Morgan",
      "email": "alex@taskflow.dev",
      "role": "member",
      "createdAt": "2026-12-14T00:00:00.000Z",
      "taskCount": 12,
      "completedCount": 3
    }
  ],
  "meta": {
    "total": 2,
    "count": 1,
    "limit": 20,
    "offset": 0,
    "hasMore": false,
    "filters": { "search": "alex", "role": "member" }
  }
}
```

### Change a role

```bash
curl -X PATCH http://localhost:4000/api/admin/users/<id>/role \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role":"admin"}'
```

Returns `{ "data": { ...publicUser } }`. Demoting the last admin returns
`409 LAST_ADMIN`; changing your own role returns `403 CANNOT_MODIFY_SELF`.

### Delete an account

```bash
curl -X DELETE http://localhost:4000/api/admin/users/<id> \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

Returns `204`. The user's tasks are removed by the `on delete cascade` foreign
key. Deleting your own account or the last admin is blocked.

### Platform statistics

```bash
curl http://localhost:4000/api/admin/stats \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

```json
{
  "data": {
    "users": {
      "total": 2,
      "admins": 1,
      "members": 1,
      "newThisWeek": 2
    },
    "tasks": {
      "total": 12,
      "todo": 6,
      "inProgress": 3,
      "done": 3,
      "overdue": 1,
      "dueToday": 1,
      "active": 9,
      "completionRate": 25
    },
    "topUsers": [
      {
        "id": "…",
        "name": "Alex Morgan",
        "email": "alex@taskflow.dev",
        "role": "member",
        "createdAt": "2026-12-14T00:00:00.000Z",
        "userId": "…",
        "taskCount": 12,
        "completedCount": 3
      }
    ],
    "generatedAt": "2026-12-14T00:00:00.000Z"
  }
}
```

## Error contract

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "…",
    "details": [
      { "field": "title", "message": "Title is required", "code": "too_small" }
    ]
  }
}
```

| Status | Codes |
| --- | --- |
| `400` | `VALIDATION_ERROR`, `INVALID_JSON` |
| `401` | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| `403` | `FORBIDDEN`, `CANNOT_MODIFY_SELF`, `CORS_ORIGIN_DENIED` |
| `404` | `TASK_NOT_FOUND`, `USER_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| `409` | `EMAIL_IN_USE`, `LAST_ADMIN` |
| `413` | `PAYLOAD_TOO_LARGE` |
| `429` | `RATE_LIMITED` |
| `500` | `INTERNAL_SERVER_ERROR` |

## Create, update and delete examples

```bash
curl -X POST http://localhost:4000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Connect the API","priority":"high","category":"Development"}'

curl -X PATCH http://localhost:4000/api/tasks/<id> \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'

curl -X DELETE http://localhost:4000/api/tasks/<id> \
  -H "Authorization: Bearer $TOKEN"
```

## Tests

```bash
# HTTP contract tests (in-memory repositories, no database required)
npm test

# PostgreSQL repository + HTTP integration tests
npm run test:db
```

`npm test` runs 20 Supertest tests covering authentication, ownership, admin
rules, task CRUD, filters, stats, and the error contract. `npm run test:db`
creates the `taskflow_test` database automatically, applies migrations, and runs
13 tests against real PostgreSQL. Together: **33 passing tests**.

The test database defaults to
`postgres://taskflow:taskflow@localhost:5433/taskflow_test`. Override it with
`TEST_DATABASE_URL` if your PostgreSQL setup differs.

### Smoke test

With the API running:

```bash
npm run smoke

# Include auth, admin, and CORS checks
SMOKE_ORIGIN=http://localhost:5173 \
SMOKE_EMAIL=admin@taskflow.dev \
SMOKE_PASSWORD='Admin12345!' \
npm run smoke

# Against a deployment
SMOKE_API_URL=https://<service>.onrender.com/api \
SMOKE_ORIGIN=https://<user>.github.io \
SMOKE_EMAIL=you@example.com \
SMOKE_PASSWORD='…' \
npm run smoke
```

The script checks health, the database status, CORS (including preflight), login,
`/auth/me`, `/tasks`, and—when the account is an admin—`/admin/stats` and
`/admin/users`. It exits non-zero on the first failure.

### First production admin

Demo accounts are seeded by migration. For a real deployment, register your own
account, then promote it:

```bash
npm run db:promote -- you@example.com
```

Run this in a Render shell, or locally with the database's external URL:

```bash
DATABASE_URL="postgresql://…external…" DATABASE_SSL=true \
  npm run db:promote -- you@example.com
```

Then demote or delete the demo admin from the admin console.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime mode |
| `PORT` | `4000` | HTTP port |
| `DATABASE_URL` | — | PostgreSQL connection string |
| `DATABASE_SSL` | `false` | Use SSL for managed PostgreSQL |
| `DB_POOL_MAX` | `10` | Maximum pool connections |
| `DB_AUTO_MIGRATE` | `false` | Apply migrations when the API boots |
| `DB_AUTO_SEED` | `false` | Ensure demo tasks when the API boots |
| `REPOSITORY` | `postgres` | `postgres` or `memory` |
| `CORS_ORIGINS` | localhost:5173/4173 | Comma-separated allowed browser origins |
| `TRUST_PROXY` | `false` | Honor the first proxy hop |
| `RATE_LIMIT_WINDOW_MS` | `900000` | General rate-limit window |
| `RATE_LIMIT_MAX` | `300` | General requests per window |
| `AUTH_RATE_LIMIT_MAX` | `20` | Login/register attempts per window |
| `JWT_SECRET` | dev-only secret | Signing key; **required 32+ chars in production** |
| `JWT_EXPIRES_IN` | `7d` | Access-token lifetime |
| `JWT_ISSUER` | `taskflow-api` | Token issuer claim |
| `JWT_AUDIENCE` | `taskflow-web` | Token audience claim |
| `BCRYPT_ROUNDS` | `12` | Password hashing cost (4 in tests) |
| `TEST_DATABASE_URL` | local test DB | Database for `npm run test:db` |

On Render, set `DATABASE_URL` to the internal database URL, `DATABASE_SSL=true`
when connecting through an external/managed URL, a strong `JWT_SECRET`,
`DB_AUTO_MIGRATE=true`, and `CORS_ORIGINS` to the GitHub Pages origin. The
repository's [`render.yaml`](../render.yaml) configures these automatically. See
[`../DEPLOYMENT.md`](../DEPLOYMENT.md) for the complete walkthrough.

## Security and operations

- bcrypt password hashing; hashes are never returned or logged.
- Stateless JWT bearer tokens with issuer/audience checks and algorithm pinning.
- Generic `401` for failed logins; dummy bcrypt comparison keeps timing similar.
- Separate, stricter rate limit on login and registration.
- Ownership enforced in SQL for every task read/write, not just in the UI.
- Admin role checks on every admin route; self and last-admin safeguards.
- Helmet security headers and a strict CORS allow-list.
- Zod request validation with structured error details.
- Parameterized SQL only; no string interpolation of user input.
- JSON body limit of 100 KB and API rate limiting.
- Request IDs in the `X-Request-Id` response header.
- `Cache-Control: no-store` on API responses.
- Pool-level error logging and database health checks.
- Graceful shutdown closes the HTTP server and the PostgreSQL pool.
- Fail-fast startup if PostgreSQL is unreachable or `JWT_SECRET` is too weak in
  production.

## Source layout

```text
backend/
├── scripts/
│   ├── migrate.js       # CLI migration runner (advisory-locked)
│   ├── promote-admin.js # Promote an existing account to admin
│   ├── seed.js          # CLI seed / reset
│   └── smoke.js         # Production/local API smoke test
├── src/
│   ├── config/          # Environment configuration
│   ├── controllers/     # HTTP handlers (auth, tasks, admin)
│   ├── data/            # In-memory demo users and tasks
│   ├── db/              # Pool, migrations, seed/reset helpers
│   ├── middleware/      # Auth, validation, errors, rate limiting
│   ├── repositories/    # PostgreSQL and in-memory implementations
│   ├── routes/          # Public, task, and admin routers
│   ├── services/        # Auth, task ownership, admin rules
│   ├── utils/           # ApiError, async wrapper, dates
│   ├── validators/      # Zod schemas for auth, tasks, admin
│   ├── app.js           # Express composition
│   ├── container.js     # Repository/service wiring
│   └── server.js        # Listener, startup check, graceful shutdown
├── test/
│   ├── api.test.js
│   ├── postgresApi.test.js
│   └── postgresRepository.test.js
├── test-utils/
│   └── testDatabase.js  # Creates/migrates the test database
└── package.json
```
