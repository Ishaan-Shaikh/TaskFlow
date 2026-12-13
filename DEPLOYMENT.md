# Deploying TaskFlow

TaskFlow deploys as two pieces:

```text
GitHub Pages (React/Vite)  ──HTTPS + bearer token──▶  Render web service (Express)
                                                              │
                                                              ▼
                                                     Render PostgreSQL 16
```

The frontend is a static build. The API owns authentication, task ownership, and
admin rules. The client never needs cookies, so the cross-origin Pages → Render
setup works with a strict CORS allow-list.

## Prerequisites

- A GitHub repository containing this project.
- A [Render](https://render.com) account (the free plan works for a demo).
- GitHub Pages enabled for the repository.
- Node.js 18+ locally if you want to run the smoke test or promote an admin from
  your machine.

## 1. Push the repository to GitHub

If the project is not a Git repository yet:

```bash
cd Task-Manager
git init
git add .
git commit -m "TaskFlow: full-stack task manager"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

`.env` files are ignored; `.env.example` files are committed.

## 2. Deploy the API and database on Render

### Option A — Blueprint (recommended)

1. Render Dashboard → **New → Blueprint**.
2. Select the GitHub repository.
3. Render reads [`render.yaml`](./render.yaml) and proposes:
   - `taskflow-db` — PostgreSQL 16, free plan
   - `taskflow-api` — Node web service, root directory `backend`, health check
     `/api/health`
4. When prompted for `CORS_ORIGINS`, enter the GitHub Pages **origin**:
   ```text
   https://<user>.github.io
   ```
   Do not include the repository path. For a custom domain use that origin
   instead, for example `https://tasks.example.com`. Multiple origins can be
   comma-separated.
5. Apply the Blueprint and wait for the deploy.

The service runs `npm ci`, then `npm start`. On boot it verifies PostgreSQL,
applies pending migrations (`DB_AUTO_MIGRATE=true`), and ensures the demo task
seed (`DB_AUTO_SEED=true`). Render's free plan does not include pre-deploy
commands, so boot-time preparation is intentional. Migrations use a PostgreSQL
advisory lock so overlapping instances cannot apply the same file twice.

Confirm the API:

```bash
curl https://<service>.onrender.com/api/health
```

Expected:

```json
{
  "status": "ok",
  "service": "taskflow-api",
  "environment": "production",
  "database": { "status": "up", "engine": "postgres" },
  "uptime": 8,
  "timestamp": "…"
}
```

The service name may be suffixed if `taskflow-api` is taken. Use the actual URL
from the Render dashboard everywhere below.

### Option B — Manual setup

1. **New → PostgreSQL**: name `taskflow-db`, database `taskflow`, user
   `taskflow`, PostgreSQL 16, same region as the web service.
2. **New → Web Service**: connect the repository.
   - Root Directory: `backend`
   - Runtime: Node
   - Build Command: `npm ci`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
   - Instance Type: Free (or higher for always-on)
3. Add environment variables:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | The database's **internal** connection string |
| `DATABASE_SSL` | `false` for Render internal; `true` for an external URL |
| `JWT_SECRET` | Generate at least 32 random characters |
| `JWT_EXPIRES_IN` | `7d` |
| `TRUST_PROXY` | `true` |
| `CORS_ORIGINS` | `https://<user>.github.io` |
| `DB_AUTO_MIGRATE` | `true` |
| `DB_AUTO_SEED` | `true` for demo tasks, `false` for an empty workspace |
| `DB_POOL_MAX` | `5` |
| `RATE_LIMIT_MAX` | `300` |
| `AUTH_RATE_LIMIT_MAX` | `20` |

`JWT_SECRET` is required in production and must be at least 32 characters or the
API refuses to start.

### Migrations without boot-time automation

If you prefer to control schema changes manually, set `DB_AUTO_MIGRATE=false`
and run migrations once from a Render shell or from your machine using the
database's external URL:

```bash
cd backend
DATABASE_URL="postgresql://…external…" DATABASE_SSL=true npm run db:migrate
DATABASE_URL="postgresql://…external…" DATABASE_SSL=true npm run db:seed
```

## 3. Deploy the frontend to GitHub Pages

1. GitHub repository → **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. GitHub repository → **Settings → Secrets and variables → Actions → Variables**.
4. Add a repository variable:

| Name | Value |
| --- | --- |
| `VITE_API_URL` | `https://<service>.onrender.com/api` |
| `VITE_SHOW_DEMO_ACCOUNTS` | optional; `false` hides the demo sign-in buttons |

5. Push to `main`, or run **Actions → Deploy frontend to GitHub Pages → Run
   workflow**.

The workflow installs from `frontend/package-lock.json`, fails early if
`VITE_API_URL` is missing, builds with Vite, and publishes `frontend/dist`.

The site is available at:

```text
https://<user>.github.io/<repo>/
```

Vite uses a relative base path, so the same build works for project sites,
`<user>.github.io` sites, and custom domains.

If the Pages URL is different from the `CORS_ORIGINS` value, update Render and
redeploy the API. Otherwise browsers will block requests with
`CORS_ORIGIN_DENIED`.

## 4. Verify the deployment

Run the smoke test locally against the deployed API:

```bash
cd backend

SMOKE_API_URL=https://<service>.onrender.com/api \
SMOKE_ORIGIN=https://<user>.github.io \
SMOKE_EMAIL=admin@taskflow.dev \
SMOKE_PASSWORD='Admin12345!' \
npm run smoke
```

It checks:

- `GET /api/health` is healthy and the database is up.
- The Pages origin is allowed, including the CORS preflight.
- Login, `/auth/me`, and `/tasks` work with a bearer token.
- Admin statistics and user listing work when the account is an admin.

Then open the Pages URL and verify:

1. The demo member and admin buttons sign in (if demo accounts are enabled).
2. Tasks load and changes persist after a refresh.
3. The admin console loads stats, user search, role changes, and the delete
   dialog.
4. Signing out clears the session; reloading returns to the sign-in screen.

## 5. Production accounts and demo data

Migrations seed two demo accounts with known passwords so the app is immediately
usable:

| Role | Email | Password |
| --- | --- | --- |
| Member | `alex@taskflow.dev` | `Password123!` |
| Admin | `admin@taskflow.dev` | `Admin12345!` |

For a public portfolio demo this is convenient. For any real deployment:

1. Register your own account through the deployed app.
2. Promote it to admin (Render shell, or locally with the external URL):

   ```bash
   cd backend
   npm run db:promote -- you@example.com
   ```

   Or, against the deployed database from your machine:

   ```bash
   DATABASE_URL="postgresql://…external…" DATABASE_SSL=true \
     npm run db:promote -- you@example.com
   ```

3. Sign in as the new admin and delete or demote the demo admin.
4. Delete the demo member if the seeded task data is not wanted.
5. Rebuild the frontend with `VITE_SHOW_DEMO_ACCOUNTS=false` so the sign-in page
   no longer advertises the demo credentials.

Demo task data can be restored at any time with `npm run db:seed` (idempotent) or
reset with `npm run db:reset` (tasks only; accounts stay).

## Free-tier notes

- Free Render web services spin down after inactivity. The first request after a
  pause can take 30–60 seconds; the Pages app shows its normal loading state.
- Free PostgreSQL instances on Render are time-limited. Check the dashboard for
  the current expiry and upgrade or recreate the database before it expires.
- Free instances share CPU. Keep `BCRYPT_ROUNDS=12` (the default) but expect
  slightly slower logins; the app's auth endpoints are rate-limited.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `CORS_ORIGIN_DENIED` | `CORS_ORIGINS` does not exactly match the browser origin | Set scheme + host only (no path), redeploy the API |
| Login returns `401 INVALID_CREDENTIALS` | Wrong password, or demo accounts were removed | Register a new account or restore the seed |
| Every request returns `401 INVALID_TOKEN` | `JWT_SECRET` changed or expired token | Sign in again; keep the secret stable |
| `/api/health` returns `503` | API cannot reach PostgreSQL | Check `DATABASE_URL`, database status, and migration logs |
| Pages deploy fails before build | `VITE_API_URL` Actions variable is missing | Add it under Settings → Actions → Variables |
| Pages loads but API calls fail | Wrong `VITE_API_URL`, or Render is cold | Check the variable, wait for the service, run the smoke test |
| Schema missing in production | `DB_AUTO_MIGRATE=false` and no manual migration | Run `npm run db:migrate` or enable boot migrations |

## Rollback

- **Frontend:** re-run the Pages workflow from an earlier commit, or revert the
  commit on `main`.
- **API:** Render keeps previous deploys; use **Rollback** in the service menu.
- **Database:** migrations are forward-only. Take a Render backup before risky
  schema changes. Rolling back code does not undo applied migrations.
