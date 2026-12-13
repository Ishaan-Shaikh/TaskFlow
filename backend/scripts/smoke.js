const DEFAULT_API_URL = "http://localhost:4000/api";

const target = (
  process.env.SMOKE_API_URL ||
  process.argv[2] ||
  DEFAULT_API_URL
).replace(/\/+$/, "");

const corsOrigin = process.env.SMOKE_ORIGIN || "";
const email = process.env.SMOKE_EMAIL || "";
const password = process.env.SMOKE_PASSWORD || "";

let checks = 0;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function ok(label, detail = "") {
  checks += 1;
  console.log(`  ✓ ${label}${detail ? ` — ${detail}` : ""}`);
}

async function call(pathname, { method = "GET", token, body, headers = {} } = {}) {
  const requestHeaders = { ...headers };

  if (body !== undefined) requestHeaders["Content-Type"] = "application/json";
  if (token) requestHeaders.Authorization = `Bearer ${token}`;

  const response = await fetch(`${target}${pathname}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

  const text = await response.text();
  let json = null;

  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // Keep the raw text for the error message.
  }

  return { response, json, text };
}

function apiError(result) {
  return (
    result.json?.error?.message ||
    result.text ||
    `HTTP ${result.response.status}`
  );
}

async function main() {
  console.log(`TaskFlow smoke test → ${target}`);

  const health = await call("/health");
  check(health.response.ok, `health check failed: ${apiError(health)}`);
  check(health.json?.status === "ok", "health status is not ok");

  const databaseStatus = health.json?.database?.status;
  check(
    databaseStatus === "up" || databaseStatus === "not_configured",
    `database is ${databaseStatus || "unknown"}`,
  );
  ok(`GET /health ${health.response.status}`, `database ${databaseStatus}`);

  if (corsOrigin) {
    const allowed = await call("/health", {
      headers: { Origin: corsOrigin },
    });
    check(
      allowed.response.headers.get("access-control-allow-origin") === corsOrigin,
      `CORS did not allow ${corsOrigin}. Update CORS_ORIGINS on the API.`,
    );

    const preflight = await fetch(`${target}/health`, {
      method: "OPTIONS",
      headers: {
        Origin: corsOrigin,
        "Access-Control-Request-Method": "GET",
      },
      signal: AbortSignal.timeout(15_000),
    });
    check(
      preflight.status === 204 &&
        preflight.headers.get("access-control-allow-origin") === corsOrigin,
      `CORS preflight failed for ${corsOrigin}`,
    );
    ok("CORS allows the Pages origin", corsOrigin);
  }

  if (email || password) {
    check(
      email && password,
      "Set both SMOKE_EMAIL and SMOKE_PASSWORD to test an authenticated flow.",
    );

    const login = await call("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    check(login.response.ok, `login failed: ${apiError(login)}`);

    const { token, user } = login.json?.data || {};
    check(token && user, "login response did not include a user and token");
    ok("POST /auth/login", `${user.email} (${user.role})`);

    const me = await call("/auth/me", { token });
    check(me.response.ok, `GET /auth/me failed: ${apiError(me)}`);
    check(me.json?.data?.id === user.id, "profile does not match the login user");
    ok("GET /auth/me");

    const tasks = await call("/tasks?limit=1", { token });
    check(tasks.response.ok, `GET /tasks failed: ${apiError(tasks)}`);
    const total = tasks.json?.meta?.total ?? 0;
    ok("GET /tasks", `${total} ${total === 1 ? "task" : "tasks"}`);

    if (user.role === "admin") {
      const stats = await call("/admin/stats", { token });
      check(stats.response.ok, `GET /admin/stats failed: ${apiError(stats)}`);
      ok(
        "GET /admin/stats",
        `${stats.json?.data?.users?.total ?? 0} users`,
      );

      const users = await call("/admin/users?limit=1", { token });
      check(users.response.ok, `GET /admin/users failed: ${apiError(users)}`);
      ok("GET /admin/users");
    }
  }

  console.log(`\nAll ${checks} smoke checks passed.`);
}

main().catch((error) => {
  console.error(`\nSmoke test failed: ${error.message}`);
  process.exitCode = 1;
});
