# TaskFlow

A full-stack task manager built module by module: React UI, Express REST API,
PostgreSQL persistence, and JWT authentication.

> **Current checkpoint: Module 5 — Deployment and handoff.**
> TaskFlow is ready to deploy with the frontend on GitHub Pages and the API +
> PostgreSQL on Render. See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full
> walkthrough.

## What works now

### Frontend

- Sign-in and registration screens with inline validation, password reveal, and
  one-click demo accounts.
- Session restore from `localStorage`, bearer tokens on every API request, and
  automatic sign-out when the API returns `401`.
- Responsive workspace with a mobile navigation drawer.
- Summary cards, weekly progress, and live task counts.
- Board view with drag-and-drop status changes and a compact list view.
- Create/edit modal, delete confirmation, complete/reopen actions.
- Search, category/scope/priority filters, sorting, light/dark themes.
- Role-aware navigation: the admin console link and account badge appear only
  for administrators; sign-out lives in the sidebar.
- Admin console with platform statistics, most-active members, a searchable and
  filterable user table, role changes, and account deletion.
- Toast feedback, loading and retry states, accessible dialogs, reduced-motion
  support.

### Backend

- Express 5 API with controller/service/repository separation.
- User accounts, bcrypt password hashing, and stateless JWT bearer tokens.
- Task CRUD plus dashboard statistics, always scoped to the signed-in owner.
- Scope, search, status, priority, and category filters, sorting, pagination.
- Admin-only user listing, role management, account deletion, and platform
  statistics, with self-modification and last-admin safeguards.
- PostgreSQL repository with parameterized SQL and a connection pool.
- SQL migrations, a tracked `schema_migrations` table, and an idempotent seed.
- Zod validation with a consistent structured error contract.
- Helmet, CORS allow-list, request IDs, separate auth rate limiting, JSON body
  limits, and generic login errors.
- Health check that reports database status, graceful shutdown, request logging.
- 20 HTTP contract tests and 13 real-PostgreSQL integration tests (33 total).

### Deployment

- Render Blueprint (`render.yaml`) for the API, PostgreSQL 16, secrets, CORS, and
  health checks.
- Optional boot-time migrations and demo seeding for Render's free plan.
- GitHub Actions workflow that builds and publishes the frontend to GitHub Pages.
- Production smoke-test script covering health, CORS, login, tasks, and admin
  routes.
- `db:promote` CLI for creating the first production administrator safely.

## Demo accounts

The migration seeds two accounts so the app is usable immediately:

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| Member | Alex Morgan | `alex@taskflow.dev` | `Password123!` |
| Admin | Avery Stone | `admin@taskflow.dev` | `Admin12345!` |

Alex owns the 12 seeded demo tasks. The admin account starts with an empty task
list and can manage accounts from the admin console. Registering a new account
creates a fresh member workspace.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, JavaScript, plain CSS |
| Backend | Node.js 18+, Express 5, Zod, `pg`, `bcryptjs`, `jsonwebtoken` |
| Database | PostgreSQL 16 |
| Auth | JWT access tokens in the `Authorization` header, bcrypt hashes |
| Deployment | GitHub Pages (frontend), Render (API + database) |

## Run locally

Requirements: Node.js 18+, npm, and Docker (or an existing PostgreSQL 14+ server).

### 1. Start PostgreSQL

From the project root:

```bash
docker compose up -d db
```

The database listens on port **5433** with user/password/database `taskflow`.

Using your own PostgreSQL instead? Create a database and update `DATABASE_URL` in
`backend/.env`.

### 2. Backend API

```bash
cd backend
npm install
cp .env.example .env
npm run db:setup
npm run dev
```

- API: <http://localhost:4000>
- Health check: <http://localhost:4000/api/health>
- API docs: [`backend/README.md`](./backend/README.md)

`db:setup` applies migrations (including the demo accounts) and seeds tasks.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

App: <http://localhost:5173>

`VITE_API_URL` defaults to `http://localhost:4000/api`. Set it to the deployed
Render URL when building for production.

### Checks

```bash
# backend: contract tests, then real PostgreSQL tests
cd backend
npm test
npm run test:db
npm audit

# against a running API (add SMOKE_EMAIL / SMOKE_PASSWORD for auth checks)
SMOKE_ORIGIN=http://localhost:5173 npm run smoke

# frontend
cd frontend
npm run build
npm audit
```

## Project structure

```text
Task-Manager/
├── frontend/               # React + Vite single-page app
│   ├── public/
│   ├── src/
│   │   ├── components/     # Screens, board/list, dialogs, admin console
│   │   ├── data/           # Demo account shortcuts
│   │   ├── hooks/          # Auth session, task state, theme
│   │   ├── services/       # Auth, task, admin, and HTTP clients
│   │   ├── styles/
│   │   └── utils/
│   ├── index.html
│   └── vite.config.js
├── backend/                # Express REST API
│   ├── scripts/            # Migration and seed CLIs
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── data/           # In-memory demo users and tasks
│   │   ├── db/
│   │   ├── middleware/     # Auth, validation, errors, rate limiting
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   ├── test/
│   ├── test-utils/
│   └── README.md           # API endpoints and auth examples
├── database/
│   ├── migrations/         # Users, tasks, and task ownership
│   └── seed.sql            # Demo tasks
├── .github/workflows/      # GitHub Pages deployment workflow
├── docker-compose.yml      # Local PostgreSQL 16
├── render.yaml             # Render Blueprint: API + PostgreSQL
├── DEPLOYMENT.md           # GitHub Pages + Render walkthrough
├── PLAN.md                 # Architecture and module acceptance criteria
└── README.md
```

## API summary

Base URL: `http://localhost:4000/api`. Task and admin routes require
`Authorization: Bearer <token>`.

### Public

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Readiness check (includes database) |
| `POST` | `/auth/register` | Create an account, return user + token |
| `POST` | `/auth/login` | Sign in, return user + token |

### Authenticated

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/auth/me` | Current profile |
| `GET` | `/tasks` | List/filter/sort/paginate own tasks |
| `POST` | `/tasks` | Create a task owned by the current user |
| `GET` | `/tasks/stats` | Dashboard totals for the current user |
| `GET` | `/tasks/:id` | Get one owned task |
| `PATCH` | `/tasks/:id` | Update an owned task |
| `DELETE` | `/tasks/:id` | Delete an owned task |

### Admin only

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/admin/stats` | Platform-wide user and task statistics |
| `GET` | `/admin/users` | List users with task counts, search and role filters |
| `PATCH` | `/admin/users/:id/role` | Promote or demote a user |
| `DELETE` | `/admin/users/:id` | Delete an account and its tasks |

See [`backend/README.md`](./backend/README.md) for query parameters, payloads,
response shapes, auth examples, error codes, and admin rules.

## Data layer

- Frontend: `frontend/src/services/apiClient.js` attaches the bearer token and
  handles session expiry. `useAuth` owns session restore and login/register/
  logout; `useTasks` owns loading, error, and mutation state.
- Backend: `backend/src/repositories/postgresTaskRepository.js` executes
  owner-scoped parameterized SQL through a shared connection pool.
  `postgresUserRepository.js` handles accounts and roles.
- Schema: `001_create_tasks.sql` defines task constraints and indexes,
  `002_create_users.sql` adds users and demo accounts, and
  `003_add_task_ownership.sql` adds the owning `user_id` with cascade delete.
- Demo data: `database/seed.sql`, applied with `npm run db:seed` or reset with
  `npm run db:reset` (tasks only; accounts are preserved).

The API also keeps in-memory repositories used by the fast contract tests and
available with `REPOSITORY=memory` for demos without a database.

## Authentication notes

- Passwords are hashed with bcrypt (cost 12) and never returned by the API.
- Tokens are signed with HS256 and include the user id as `sub`, plus name,
  email, and role claims. The API re-loads the user on every request, so role
  changes take effect on the next request.
- Sessions live in `localStorage` under `taskflow.session.v1`; logout clears the
  client session. There are no cookies, so the GitHub Pages client can call the
  Render API cross-origin without third-party cookie restrictions.
- A `401` response clears the stored session and returns the user to sign-in.
- Admins cannot change or delete their own account, and at least one admin must
  always remain.

## Deployment

The frontend deploys to GitHub Pages and the API + PostgreSQL to Render. The
repository includes everything needed:

- `render.yaml` — Render Blueprint with a free PostgreSQL 16 database and a Node
  web service, generated JWT secret, health check, and boot-time migrations.
- `.github/workflows/deploy-pages.yml` — builds the Vite app and publishes it to
  GitHub Pages on every push to `main` (or manually).
- `backend/scripts/smoke.js` — verifies health, CORS, login, tasks, and admin
  routes against the deployed API.

Quick start:

1. Push the repository to GitHub.
2. On Render: **New → Blueprint**, select the repo, and set `CORS_ORIGINS` to the
   Pages origin (for example `https://<user>.github.io`).
3. In GitHub: **Settings → Pages → Source: GitHub Actions**, then add the
   Actions variable `VITE_API_URL=https://<service>.onrender.com/api`.
4. Run the Pages workflow, then execute the production smoke test.

Full environment tables, first-admin steps, custom domains, and free-tier notes
are in [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Module roadmap

- [x] Module 0 — Plan and scaffold
- [x] Module 1 — Front-end UI
- [x] Module 2 — REST API
- [x] Module 3 — PostgreSQL integration
- [x] Module 4 — Authentication and authorization
- [x] Module 5 — Deployment and handoff

See [`PLAN.md`](./PLAN.md) for the data model, full endpoint plan, auth strategy,
and acceptance criteria.
