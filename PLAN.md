# TaskFlow — Full-Stack Task Manager

## 1. Product scope

TaskFlow is a responsive task manager where authenticated users can create, edit,
filter, complete, and delete their own tasks. Administrators get an additional
user-management view and can see platform-wide task statistics.

The application is intentionally split into four checkpoints so each layer can be
run and verified before the next one is added.

## 2. Stack and deployment

| Layer | Technology | Deployment |
| --- | --- | --- |
| Front end | React 18, Vite, JavaScript, plain CSS | GitHub Pages |
| Back end | Node.js, Express, JavaScript | Render Web Service |
| Database | PostgreSQL | Render PostgreSQL |
| Auth | JWT access tokens, bcrypt password hashing, role checks | — |
| CI/CD | GitHub Actions for the frontend; Render auto-deploy for the API | — |

### Repository shape

```text
Task-Manager/
├── frontend/               # React + Vite single-page application
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/       # REST API client
│   │   ├── styles/
│   │   └── utils/
│   ├── index.html
│   └── vite.config.js
├── backend/                # Express REST API
│   ├── scripts/            # Migration and seed CLIs
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── data/
│   │   ├── db/             # Pool, migrations, seed helpers
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   ├── container.js
│   │   └── server.js
│   ├── test/
│   ├── test-utils/
│   └── package.json
├── database/               # SQL migrations and seed data
├── .github/workflows/      # GitHub Pages deployment
├── docker-compose.yml      # Local PostgreSQL 16
├── render.yaml             # Render Blueprint: API + PostgreSQL
├── DEPLOYMENT.md           # Deployment walkthrough
├── PLAN.md
└── README.md
```

## 3. Data model

### `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | UUID | Primary key, `gen_random_uuid()` |
| `name` | varchar(80) | Required |
| `email` | varchar(255) | Required; unique case-insensitive index |
| `password_hash` | text | bcrypt hash, never returned |
| `role` | varchar(20) | `member` or `admin`, default `member` |
| `created_at` | timestamptz | Default now |

### `tasks`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | UUID / serial | Primary key |
| `user_id` | FK → users | Owner, indexed, cascade delete |
| `title` | varchar(120) | Required |
| `description` | text | Optional, max 1000 |
| `status` | varchar(20) | `todo`, `in-progress`, `done` |
| `priority` | varchar(10) | `low`, `medium`, `high` |
| `category` | varchar(40) | Design, Development, Marketing, Research, Personal |
| `due_date` | date | Optional |
| `completed_at` | timestamptz | Set when moved to `done` |
| `created_at` / `updated_at` | timestamptz | Audit fields |

## 4. REST API

Base URL: `https://<render-service>.onrender.com/api`

### Public

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Render/readiness check |
| `POST` | `/auth/register` | Create account, return user + token |
| `POST` | `/auth/login` | Authenticate, return user + token |

### Authenticated user

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/auth/me` | Current profile |
| `GET` | `/tasks` | List own tasks (search, status, priority, category, sort) |
| `POST` | `/tasks` | Create a task |
| `GET` | `/tasks/:id` | Get one owned task |
| `PATCH` | `/tasks/:id` | Update an owned task |
| `DELETE` | `/tasks/:id` | Delete an owned task |
| `GET` | `/tasks/stats` | Dashboard totals |

### Admin only

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/admin/users` | List users and task counts |
| `PATCH` | `/admin/users/:id/role` | Promote/demote a user |
| `DELETE` | `/admin/users/:id` | Delete an account and its tasks |
| `GET` | `/admin/stats` | Platform-wide statistics |

### API conventions

- JSON request/response bodies.
- Consistent error shape: `{ "error": { "code", "message", "requestId", "details" } }`.
- `400` validation/malformed JSON, `401` unauthenticated/bad credentials, `403`
  forbidden, `404` missing, `409` duplicate email/last admin, `429` rate limited,
  `500` unexpected error.
- Pagination on list endpoints with a default limit of 50.
- Access token sent as `Authorization: Bearer <token>`.
- CORS restricted to the deployed GitHub Pages origin and localhost dev origin.
- `helmet`, request logging, rate limiting, input validation.

## 5. Authentication and authorization (implemented)

1. Register with name, email, and password; validate password strength.
2. Hash passwords with bcrypt (cost 12); never return password hashes.
3. Sign short-lived JWT access tokens with `{ sub, role }`.
4. Frontend stores the token and attaches it to API requests.
5. `authenticate` middleware validates the token and loads the user.
6. `authorize("admin")` middleware guards admin-only routes.
7. Task queries always include `user_id = req.user.id`; IDs never grant access by
   themselves. Members cannot access another user's task (`404`/`403`).
8. Front end has login/register screens, protected routes, session restore, and
   role-aware navigation (admin link only for admins).
9. Logout clears the client session; a `401` response redirects to login.
10. Production hardening: HTTPS-only, strict CORS, no secrets in the repo,
    rate-limited auth endpoints, generic login errors.

## 6. Build milestones

### Module 0 — Plan and scaffold ✅

- Define architecture, data model, API surface, and deployment target.
- Create repository scaffolding and documentation.
- Acceptance: plan reviewed and approved.

### Module 1 — Front-end UI ✅

- React + Vite app shell with sidebar, top bar, responsive mobile drawer.
- Dashboard with summary cards and live task metrics.
- Task board and list views; search, scope/category/priority filters, sorting.
- Create/edit modal, delete confirmation, complete toggle, drag-and-drop status.
- Empty states, toast feedback, keyboard-friendly dialogs, light/dark themes.
- Temporary `localStorage` task repository with seeded demo data.
- GitHub Pages-ready Vite build and instructions.
- Acceptance: `npm run dev` opens a polished, fully interactive UI; task changes
  persist after a page reload; `npm run build` succeeds.

### Module 2 — REST API ✅

- Express app, route/controller/service/repository layering, validation, errors.
- Complete task CRUD and stats endpoints with an in-memory repository.
- Scope/search/status/priority/category filters, sorting, and pagination.
- CORS, security headers, request logging, rate limiting, health check, and
  request IDs.
- Zod request validation with structured error responses.
- 13 HTTP integration tests using Node's test runner and Supertest.
- Acceptance met: full CRUD works through HTTP; validation and error contract
  proven; `npm test` passes.

### Module 3 — PostgreSQL integration ✅

- Versioned SQL schema with constraints, indexes, a `schema_migrations` table,
  and an `updated_at` trigger.
- Idempotent demo seed driven by the app's local calendar date.
- `pg` connection pool plus a PostgreSQL repository implementing the same
  interface as the in-memory repository.
- Repository injection through a container; `createApp` accepts a service for
  testability.
- API and seed share one “today” definition so scopes, stats, and the UI agree.
- Health check reports PostgreSQL readiness and returns `503` when it is down.
- Fail-fast startup, pool error logging, graceful shutdown.
- Docker Compose for local PostgreSQL 16 on port 5433.
- Frontend switched from localStorage to the REST API with loading, retry, and
  mutation error states.
- 13 HTTP contract tests plus 8 real-PostgreSQL integration tests.
- Acceptance met: API CRUD persists across restarts; constraints are enforced;
  the UI reads and writes through the API and database.

### Module 4 — Authentication & authorization ✅ (current checkpoint)

- `users` table with unique lowercase email, `member`/`admin` roles, bcrypt
  password hashes, and seeded demo accounts.
- Register, login, and current-profile endpoints returning `{ user, token }`.
- JWT access tokens (HS256, issuer/audience checks, 7-day default) sent as
  `Authorization: Bearer <token>`; the API reloads the user each request.
- `authenticate` and `authorize("admin")` middleware; stricter rate limiting on
  auth endpoints; generic login failures and dummy bcrypt comparisons.
- Per-user task ownership enforced in every repository query; other owners' ids
  return `404`. Migration `003` adds `user_id` with cascade delete.
- Admin console API: user list with task/completed totals, search and role
  filters, role changes, account deletion, and platform statistics.
- Admin guardrails: cannot modify/delete your own account; at least one admin
  must remain.
- Front-end login/register screen with validation, password reveal, demo
  accounts, session restore, bearer-token client, `401` sign-out, and role-aware
  navigation.
- Admin dashboard with platform cards, most-active members, filterable user
  table, role actions, delete confirmation, and refresh feedback.
- 20 in-memory HTTP tests plus 13 PostgreSQL integration tests (33 total);
  `npm audit` clean in both packages.
- Acceptance met: unauthenticated requests fail; users only see and modify their
  own tasks; admins reach admin-only endpoints; the SPA authenticates with
  bearer tokens and has no cookie dependency, ready for GitHub Pages → Render.

### Module 5 — Deployment and handoff ✅ (current checkpoint)

- `render.yaml` Blueprint for a free PostgreSQL 16 database and Node web
  service, with generated JWT secret, health check, proxy trust, CORS variable,
  and optional boot-time migrations/seed.
- Advisory-locked migrations plus `DB_AUTO_MIGRATE` / `DB_AUTO_SEED` startup
  flags so Render's free plan needs no pre-deploy command.
- `.github/workflows/deploy-pages.yml` builds the Vite app and publishes it to
  GitHub Pages on pushes to `main` or manual runs; fails clearly when
  `VITE_API_URL` is missing.
- Relative Vite base path supports project sites, user sites, and custom domains.
- `npm run smoke` verifies health, database, CORS + preflight, login, tasks, and
  admin routes against local or deployed APIs.
- `npm run db:promote` creates the first production administrator from an
  existing account.
- `VITE_SHOW_DEMO_ACCOUNTS=false` hides demo shortcuts for private deployments.
- Production guide with Render/Pages steps, environment tables, first-admin
  procedure, free-tier caveats, troubleshooting, and rollback.
- Verified locally: production-mode boot applied all 3 migrations and seeded 12
  tasks on a blank database; smoke tests passed for member, admin, CORS, and a
  simulated Pages origin.
- Deployment configuration complete. A live GitHub Pages + Render deployment
  requires the user's repository remote and Render account.

## 7. Definition of done

- All five modules completed and verified.
- Responsive UI with no layout breakage at mobile, tablet, and desktop widths.
- No secrets committed; validation, auth, and ownership checks enforced server-side.
- Client and API deploy successfully to GitHub Pages and Render.
- README documents local setup, test commands, API endpoints, and deployment.
