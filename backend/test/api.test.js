import assert from "node:assert/strict";
import { before, beforeEach, describe, test } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";
import { DEMO_CREDENTIALS, DEMO_USER_IDS } from "../src/data/demoUsers.js";
import { createInMemoryTaskRepository } from "../src/repositories/inMemoryTaskRepository.js";
import { createInMemoryUserRepository } from "../src/repositories/inMemoryUserRepository.js";
import { createAdminService } from "../src/services/adminService.js";
import { createAuthService } from "../src/services/authService.js";
import { createTaskService } from "../src/services/taskService.js";
import { getDateOffset } from "../src/utils/date.js";

const API = "/api";
const taskRepository = createInMemoryTaskRepository();
const userRepository = createInMemoryUserRepository();
const app = createApp({
  taskService: createTaskService(taskRepository),
  authService: createAuthService({ userRepository }),
  adminService: createAdminService({ userRepository, taskRepository }),
});

let memberToken;
let adminToken;

function auth(req, token = memberToken) {
  return req.set("Authorization", `Bearer ${token}`);
}

async function login(credentials) {
  const response = await request(app)
    .post(`${API}/auth/login`)
    .send(credentials)
    .expect(200);
  return response.body.data;
}

async function registerUser(overrides = {}) {
  const payload = {
    name: "Robin Member",
    email: "robin@example.com",
    password: "Password123!",
    ...overrides,
  };
  const response = await request(app)
    .post(`${API}/auth/register`)
    .send(payload)
    .expect(201);
  return { ...response.body.data, password: payload.password };
}

before(async () => {
  memberToken = (await login(DEMO_CREDENTIALS.member)).token;
  adminToken = (await login(DEMO_CREDENTIALS.admin)).token;
});

beforeEach(() => {
  userRepository.reset();
  taskRepository.reset();
});

describe("TaskFlow API", () => {
  test("GET /api/health reports readiness", async () => {
    const response = await request(app).get(`${API}/health`).expect(200);

    assert.equal(response.body.status, "ok");
    assert.equal(response.body.service, "taskflow-api");
    assert.match(
      response.headers["x-request-id"],
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  test("CORS allows configured origins and rejects unknown origins", async () => {
    const allowed = await request(app)
      .get(`${API}/health`)
      .set("Origin", "http://localhost:5173")
      .expect(200);
    assert.equal(
      allowed.headers["access-control-allow-origin"],
      "http://localhost:5173",
    );

    const denied = await request(app)
      .get(`${API}/health`)
      .set("Origin", "https://not-allowed.example")
      .expect(403);
    assert.equal(denied.body.error.code, "CORS_ORIGIN_DENIED");
  });

  test("registration returns a public user and a usable token", async () => {
    const { user, token, password } = await registerUser({
      email: "NEW.MEMBER@Example.com",
    });

    assert.equal(user.name, "Robin Member");
    assert.equal(user.email, "new.member@example.com");
    assert.equal(user.role, "member");
    assert.equal(user.passwordHash, undefined);
    assert.ok(token);

    const me = await request(app)
      .get(`${API}/auth/me`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    assert.equal(me.body.data.id, user.id);
    assert.equal(me.body.data.email, "new.member@example.com");

    const signedIn = await request(app)
      .post(`${API}/auth/login`)
      .send({ email: "new.member@example.com", password })
      .expect(200);
    assert.equal(signedIn.body.data.user.id, user.id);
  });

  test("registration validates input and rejects duplicate emails", async () => {
    await registerUser();

    const duplicate = await request(app)
      .post(`${API}/auth/register`)
      .send({
        name: "Another Robin",
        email: "ROBIN@example.com",
        password: "Password123!",
      })
      .expect(409);
    assert.equal(duplicate.body.error.code, "EMAIL_IN_USE");

    const weak = await request(app)
      .post(`${API}/auth/register`)
      .send({ name: "Weak", email: "weak@example.com", password: "password" })
      .expect(400);
    assert.equal(weak.body.error.code, "VALIDATION_ERROR");
    assert.ok(
      weak.body.error.details.some((detail) => detail.field === "password"),
    );

    const missingName = await request(app)
      .post(`${API}/auth/register`)
      .send({ email: "noname@example.com", password: "Password123!" })
      .expect(400);
    assert.equal(missingName.body.error.code, "VALIDATION_ERROR");
  });

  test("login uses generic errors and rejects unknown accounts", async () => {
    const wrongPassword = await request(app)
      .post(`${API}/auth/login`)
      .send({ ...DEMO_CREDENTIALS.member, password: "Wrong12345!" })
      .expect(401);
    assert.equal(wrongPassword.body.error.code, "INVALID_CREDENTIALS");

    const unknown = await request(app)
      .post(`${API}/auth/login`)
      .send({ email: "nobody@example.com", password: "Password123!" })
      .expect(401);
    assert.equal(unknown.body.error.code, "INVALID_CREDENTIALS");
  });

  test("protected routes require a valid bearer token", async () => {
    const missing = await request(app).get(`${API}/tasks`).expect(401);
    assert.equal(missing.body.error.code, "AUTH_REQUIRED");

    const invalid = await request(app)
      .get(`${API}/tasks`)
      .set("Authorization", "Bearer not-a-token")
      .expect(401);
    assert.equal(invalid.body.error.code, "INVALID_TOKEN");

    const stats = await request(app).get(`${API}/tasks/stats`).expect(401);
    assert.equal(stats.body.error.code, "AUTH_REQUIRED");

    const create = await request(app)
      .post(`${API}/tasks`)
      .send({ title: "No token" })
      .expect(401);
    assert.equal(create.body.error.code, "AUTH_REQUIRED");
  });

  test("GET /api/tasks returns the user's seeded tasks with metadata", async () => {
    const response = await auth(
      request(app).get(`${API}/tasks`),
    ).expect(200);

    assert.equal(response.body.meta.total, 12);
    assert.equal(response.body.meta.count, 12);
    assert.equal(response.body.meta.limit, 50);
    assert.equal(response.body.data.length, 12);
    assert.equal(response.body.data[0].title, "Share the team retro notes");
    assert.ok(
      response.body.data.every(
        (task) => task.userId === DEMO_USER_IDS.member,
      ),
    );
  });

  test("GET /api/tasks applies scope, status, search, category and priority filters", async () => {
    const completed = await auth(
      request(app).get(`${API}/tasks?scope=completed`),
    ).expect(200);
    assert.equal(completed.body.meta.total, 3);
    assert.ok(completed.body.data.every((task) => task.status === "done"));

    const development = await auth(
      request(app).get(`${API}/tasks?category=Development&priority=high`),
    ).expect(200);
    assert.equal(development.body.meta.total, 3);
    assert.ok(
      development.body.data.every(
        (task) =>
          task.category === "Development" && task.priority === "high",
      ),
    );

    const search = await auth(
      request(app).get(`${API}/tasks?search=accessibility`),
    ).expect(200);
    assert.equal(search.body.meta.total, 1);
    assert.equal(
      search.body.data[0].title,
      "Ship navigation accessibility fixes",
    );

    const today = await auth(
      request(app).get(`${API}/tasks?scope=today`),
    ).expect(200);
    assert.equal(today.body.meta.total, 1);
  });

  test("GET /api/tasks sorts and paginates results", async () => {
    const priority = await auth(
      request(app).get(`${API}/tasks?sort=priority&limit=5`),
    ).expect(200);
    assert.equal(priority.body.data.length, 5);
    assert.equal(priority.body.data[0].priority, "high");
    assert.equal(priority.body.meta.hasMore, true);

    const secondPage = await auth(
      request(app).get(`${API}/tasks?sort=priority&limit=5&offset=5`),
    ).expect(200);
    assert.equal(secondPage.body.data.length, 5);
    assert.notEqual(secondPage.body.data[0].id, priority.body.data[0].id);
  });

  test("GET /api/tasks/stats returns the user's dashboard totals", async () => {
    const response = await auth(
      request(app).get(`${API}/tasks/stats`),
    ).expect(200);

    assert.deepEqual(response.body.data, {
      total: 12,
      todo: 6,
      inProgress: 3,
      done: 3,
      overdue: 1,
      dueToday: 1,
      active: 9,
      completionRate: 25,
    });

    const empty = await auth(
      request(app).get(`${API}/tasks/stats`),
      adminToken,
    ).expect(200);
    assert.equal(empty.body.data.total, 0);
    assert.equal(empty.body.data.completionRate, 0);
  });

  test("POST /api/tasks creates a task owned by the current user", async () => {
    const payload = {
      title: "Connect the REST API",
      description: "Replace the local demo adapter.",
      priority: "high",
      category: "Development",
      dueDate: getDateOffset(2),
    };

    const created = await auth(
      request(app).post(`${API}/tasks`).send(payload),
    ).expect(201);

    assert.match(created.body.data.id, /^[0-9a-f-]{36}$/);
    assert.equal(created.body.data.status, "todo");
    assert.equal(created.body.data.completedAt, null);
    assert.equal(created.body.data.title, payload.title);
    assert.equal(created.body.data.userId, DEMO_USER_IDS.member);
    assert.equal(created.headers.location, `/api/tasks/${created.body.data.id}`);

    const fetched = await auth(
      request(app).get(`${API}/tasks/${created.body.data.id}`),
    ).expect(200);
    assert.equal(fetched.body.data.title, payload.title);
  });

  test("POST /api/tasks rejects missing and unknown fields", async () => {
    const missingTitle = await auth(
      request(app).post(`${API}/tasks`).send({ priority: "high" }),
    ).expect(400);
    assert.equal(missingTitle.body.error.code, "VALIDATION_ERROR");
    assert.ok(
      missingTitle.body.error.details.some(
        (detail) => detail.field === "title",
      ),
    );

    const unknownField = await auth(
      request(app)
        .post(`${API}/tasks`)
        .send({ title: "A task", owner: "someone-else" }),
    ).expect(400);
    assert.equal(unknownField.body.error.code, "VALIDATION_ERROR");

    const invalidStatus = await auth(
      request(app)
        .post(`${API}/tasks`)
        .send({ title: "A task", status: "archived" }),
    ).expect(400);
    assert.equal(invalidStatus.body.error.code, "VALIDATION_ERROR");
  });

  test("PATCH /api/tasks/:id updates fields and completedAt transitions", async () => {
    const created = await auth(
      request(app).post(`${API}/tasks`).send({ title: "Finish module four" }),
    ).expect(201);
    const { id } = created.body.data;

    const edited = await auth(
      request(app)
        .patch(`${API}/tasks/${id}`)
        .send({ title: "Finish module four", priority: "high" }),
    ).expect(200);
    assert.equal(edited.body.data.priority, "high");
    assert.equal(edited.body.data.completedAt, null);

    const completed = await auth(
      request(app).patch(`${API}/tasks/${id}`).send({ status: "done" }),
    ).expect(200);
    assert.equal(completed.body.data.status, "done");
    assert.ok(completed.body.data.completedAt);

    const renamed = await auth(
      request(app)
        .patch(`${API}/tasks/${id}`)
        .send({ title: "Finish and verify module four" }),
    ).expect(200);
    assert.equal(
      renamed.body.data.completedAt,
      completed.body.data.completedAt,
    );

    const reopened = await auth(
      request(app).patch(`${API}/tasks/${id}`).send({ status: "todo" }),
    ).expect(200);
    assert.equal(reopened.body.data.completedAt, null);
  });

  test("PATCH /api/tasks/:id rejects empty and invalid bodies", async () => {
    const id = "10000000-0000-4000-8000-000000000001";

    const empty = await auth(
      request(app).patch(`${API}/tasks/${id}`).send({}),
    ).expect(400);
    assert.equal(empty.body.error.code, "VALIDATION_ERROR");

    const badId = await auth(
      request(app)
        .patch(`${API}/tasks/not-a-uuid`)
        .send({ title: "No match" }),
    ).expect(400);
    assert.equal(badId.body.error.code, "VALIDATION_ERROR");
  });

  test("DELETE /api/tasks/:id removes a task and returns 404 afterwards", async () => {
    const created = await auth(
      request(app).post(`${API}/tasks`).send({ title: "Temporary task" }),
    ).expect(201);

    await auth(
      request(app).delete(`${API}/tasks/${created.body.data.id}`),
    ).expect(204);

    const missing = await auth(
      request(app).get(`${API}/tasks/${created.body.data.id}`),
    ).expect(404);
    assert.equal(missing.body.error.code, "TASK_NOT_FOUND");
  });

  test("tasks are isolated between accounts", async () => {
    const robin = await registerUser();
    const alexTask = "10000000-0000-4000-8000-000000000001";

    const list = await auth(
      request(app).get(`${API}/tasks`),
      robin.token,
    ).expect(200);
    assert.equal(list.body.meta.total, 0);

    const read = await auth(
      request(app).get(`${API}/tasks/${alexTask}`),
      robin.token,
    ).expect(404);
    assert.equal(read.body.error.code, "TASK_NOT_FOUND");

    const update = await auth(
      request(app)
        .patch(`${API}/tasks/${alexTask}`)
        .send({ title: "Hijacked" }),
      robin.token,
    ).expect(404);
    assert.equal(update.body.error.code, "TASK_NOT_FOUND");

    const remove = await auth(
      request(app).delete(`${API}/tasks/${alexTask}`),
      robin.token,
    ).expect(404);
    assert.equal(remove.body.error.code, "TASK_NOT_FOUND");

    const created = await auth(
      request(app)
        .post(`${API}/tasks`)
        .send({ title: "Robin's first task" }),
      robin.token,
    ).expect(201);
    assert.equal(created.body.data.userId, robin.user.id);

    const robinList = await auth(
      request(app).get(`${API}/tasks`),
      robin.token,
    ).expect(200);
    assert.equal(robinList.body.meta.total, 1);

    const alexList = await auth(
      request(app).get(`${API}/tasks`),
    ).expect(200);
    assert.equal(alexList.body.meta.total, 12);
  });

  test("admin routes reject members and report platform totals", async () => {
    const forbidden = await auth(
      request(app).get(`${API}/admin/stats`),
    ).expect(403);
    assert.equal(forbidden.body.error.code, "FORBIDDEN");

    const stats = await auth(
      request(app).get(`${API}/admin/stats`),
      adminToken,
    ).expect(200);

    assert.equal(stats.body.data.users.total, 2);
    assert.equal(stats.body.data.users.admins, 1);
    assert.equal(stats.body.data.users.members, 1);
    assert.equal(stats.body.data.tasks.total, 12);
    assert.equal(stats.body.data.tasks.done, 3);
    assert.equal(stats.body.data.topUsers[0].name, "Alex Morgan");
    assert.equal(stats.body.data.topUsers[0].taskCount, 12);
    assert.equal(stats.body.data.topUsers[0].completedCount, 3);

    const users = await auth(
      request(app).get(`${API}/admin/users?search=alex`),
      adminToken,
    ).expect(200);
    assert.equal(users.body.meta.total, 1);
    assert.equal(users.body.data[0].email, "alex@taskflow.dev");
    assert.equal(users.body.data[0].passwordHash, undefined);
  });

  test("admins can promote and delete users but not themselves", async () => {
    const robin = await registerUser();

    const promoted = await auth(
      request(app)
        .patch(`${API}/admin/users/${robin.user.id}/role`)
        .send({ role: "admin" }),
      adminToken,
    ).expect(200);
    assert.equal(promoted.body.data.role, "admin");

    const selfRole = await auth(
      request(app)
        .patch(`${API}/admin/users/${DEMO_USER_IDS.admin}/role`)
        .send({ role: "member" }),
      adminToken,
    ).expect(403);
    assert.equal(selfRole.body.error.code, "CANNOT_MODIFY_SELF");

    const selfDelete = await auth(
      request(app).delete(`${API}/admin/users/${DEMO_USER_IDS.admin}`),
      adminToken,
    ).expect(403);
    assert.equal(selfDelete.body.error.code, "CANNOT_MODIFY_SELF");

    await auth(
      request(app).delete(`${API}/admin/users/${robin.user.id}`),
      adminToken,
    ).expect(204);

    const users = await auth(
      request(app).get(`${API}/admin/users?search=robin`),
      adminToken,
    ).expect(200);
    assert.equal(users.body.meta.total, 0);
  });

  test("missing tasks and unknown routes use the error contract", async () => {
    const task = await auth(
      request(app).get(`${API}/tasks/10000000-0000-4000-8000-000000000099`),
    ).expect(404);
    assert.equal(task.body.error.code, "TASK_NOT_FOUND");
    assert.ok(task.body.error.requestId);

    const route = await request(app).get(`${API}/unknown`).expect(404);
    assert.equal(route.body.error.code, "ROUTE_NOT_FOUND");
  });

  test("malformed JSON returns a structured 400", async () => {
    const response = await auth(
      request(app)
        .post(`${API}/tasks`)
        .set("Content-Type", "application/json")
        .send('{"title":'),
    ).expect(400);

    assert.equal(response.body.error.code, "INVALID_JSON");
  });
});
