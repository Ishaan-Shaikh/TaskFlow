import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";
import { DEMO_CREDENTIALS, DEMO_USER_IDS } from "../src/data/demoUsers.js";
import { resetDatabase } from "../src/db/seed.js";
import { createPostgresTaskRepository } from "../src/repositories/postgresTaskRepository.js";
import { createPostgresUserRepository } from "../src/repositories/postgresUserRepository.js";
import { createAdminService } from "../src/services/adminService.js";
import { createAuthService } from "../src/services/authService.js";
import { createTaskService } from "../src/services/taskService.js";
import { prepareTestDatabase } from "../test-utils/testDatabase.js";

const API = "/api";
const url = process.env.TEST_DATABASE_URL;

describe(
  "TaskFlow API with PostgreSQL",
  {
    skip: url ? false : "Set TEST_DATABASE_URL to run database integration tests",
  },
  () => {
    let pool;
    let app;
    let memberToken;
    let adminToken;

    before(async () => {
      pool = await prepareTestDatabase(url);
      const taskRepository = createPostgresTaskRepository(pool);
      const userRepository = createPostgresUserRepository(pool);

      app = createApp({
        taskService: createTaskService(taskRepository),
        authService: createAuthService({ userRepository }),
        adminService: createAdminService({ userRepository, taskRepository }),
        healthCheck: async () => {
          await pool.query("select 1");
          return { engine: "postgres" };
        },
      });

      const member = await request(app)
        .post(`${API}/auth/login`)
        .send(DEMO_CREDENTIALS.member)
        .expect(200);
      memberToken = member.body.data.token;

      const admin = await request(app)
        .post(`${API}/auth/login`)
        .send(DEMO_CREDENTIALS.admin)
        .expect(200);
      adminToken = admin.body.data.token;
    });

    beforeEach(async () => {
      await resetDatabase(pool);
    });

    after(async () => {
      await pool.end();
    });

    function auth(req, token = memberToken) {
      return req.set("Authorization", `Bearer ${token}`);
    }

    test("health reports the database as up", async () => {
      const response = await request(app).get(`${API}/health`).expect(200);

      assert.equal(response.body.status, "ok");
      assert.equal(response.body.database.status, "up");
      assert.equal(response.body.database.engine, "postgres");
    });

    test("login reads demo users from PostgreSQL", async () => {
      const me = await auth(request(app).get(`${API}/auth/me`)).expect(200);

      assert.equal(me.body.data.id, DEMO_USER_IDS.member);
      assert.equal(me.body.data.email, "alex@taskflow.dev");
      assert.equal(me.body.data.role, "member");
      assert.equal(me.body.data.passwordHash, undefined);

      const admin = await auth(
        request(app).get(`${API}/auth/me`),
        adminToken,
      ).expect(200);
      assert.equal(admin.body.data.role, "admin");
    });

    test("tasks are served from PostgreSQL and scoped to the owner", async () => {
      const response = await auth(
        request(app).get(`${API}/tasks`),
      ).expect(200);

      assert.equal(response.body.meta.total, 12);
      assert.equal(response.body.data.length, 12);
      assert.equal(response.body.data[0].title, "Share the team retro notes");

      const admin = await auth(
        request(app).get(`${API}/tasks`),
        adminToken,
      ).expect(200);
      assert.equal(admin.body.meta.total, 0);
    });

    test("POST persists owned rows and DELETE removes them", async () => {
      const created = await auth(
        request(app)
          .post(`${API}/tasks`)
          .send({
            title: "Database-backed task",
            priority: "high",
            category: "Development",
          }),
      ).expect(201);

      const { id } = created.body.data;
      const stored = await pool.query(
        "select title, user_id from tasks where id = $1",
        [id],
      );
      assert.equal(stored.rows[0].title, "Database-backed task");
      assert.equal(stored.rows[0].user_id, DEMO_USER_IDS.member);

      await auth(
        request(app).delete(`${API}/tasks/${id}`),
      ).expect(204);

      const gone = await pool.query("select 1 from tasks where id = $1", [id]);
      assert.equal(gone.rowCount, 0);
    });

    test("registration writes to PostgreSQL and signs in", async () => {
      const registered = await request(app)
        .post(`${API}/auth/register`)
        .send({
          name: "Database Member",
          email: "dbmember@example.com",
          password: "Password123!",
        })
        .expect(201);

      assert.equal(registered.body.data.user.role, "member");

      const stored = await pool.query(
        "select email, password_hash from users where id = $1",
        [registered.body.data.user.id],
      );
      assert.equal(stored.rows[0].email, "dbmember@example.com");
      assert.match(stored.rows[0].password_hash, /^\$2[aby]\$/);

      const login = await request(app)
        .post(`${API}/auth/login`)
        .send({ email: "dbmember@example.com", password: "Password123!" })
        .expect(200);
      assert.equal(
        login.body.data.user.id,
        registered.body.data.user.id,
      );

      const theirTasks = await auth(
        request(app).get(`${API}/tasks`),
        login.body.data.token,
      ).expect(200);
      assert.equal(theirTasks.body.meta.total, 0);
    });

    test("stats are read from owner-scoped SQL aggregates", async () => {
      const response = await auth(
        request(app).get(`${API}/tasks/stats`),
      ).expect(200);

      assert.equal(response.body.data.total, 12);
      assert.equal(response.body.data.done, 3);
      assert.equal(response.body.data.completionRate, 25);
    });

    test("admin stats and user management run against PostgreSQL", async () => {
      const stats = await auth(
        request(app).get(`${API}/admin/stats`),
        adminToken,
      ).expect(200);

      assert.equal(stats.body.data.users.total, 2);
      assert.equal(stats.body.data.tasks.total, 12);
      assert.equal(stats.body.data.topUsers[0].email, "alex@taskflow.dev");

      const users = await auth(
        request(app).get(`${API}/admin/users`),
        adminToken,
      ).expect(200);
      assert.equal(users.body.meta.total, 2);

      const registered = await request(app)
        .post(`${API}/auth/register`)
        .send({
          name: "Promote Me",
          email: "promote@example.com",
          password: "Password123!",
        })
        .expect(201);

      const promoted = await auth(
        request(app)
          .patch(`${API}/admin/users/${registered.body.data.user.id}/role`)
          .send({ role: "admin" }),
        adminToken,
      ).expect(200);
      assert.equal(promoted.body.data.role, "admin");

      const membersOnly = await auth(
        request(app).get(`${API}/admin/users?role=member`),
        adminToken,
      ).expect(200);
      assert.equal(membersOnly.body.meta.total, 1);

      await auth(
        request(app).delete(
          `${API}/admin/users/${registered.body.data.user.id}`,
        ),
        adminToken,
      ).expect(204);

      const remaining = await pool.query(
        "select 1 from users where email = $1",
        ["promote@example.com"],
      );
      assert.equal(remaining.rowCount, 0);
    });

    test("deleting a user cascades their tasks", async () => {
      const registered = await request(app)
        .post(`${API}/auth/register`)
        .send({
          name: "Task Owner",
          email: "taskowner@example.com",
          password: "Password123!",
        })
        .expect(201);

      await auth(
        request(app)
          .post(`${API}/tasks`)
          .send({ title: "Will be cascaded" }),
        registered.body.data.token,
      ).expect(201);

      await auth(
        request(app).delete(
          `${API}/admin/users/${registered.body.data.user.id}`,
        ),
        adminToken,
      ).expect(204);

      const tasks = await pool.query(
        "select 1 from tasks where user_id = $1",
        [registered.body.data.user.id],
      );
      assert.equal(tasks.rowCount, 0);
    });
  },
);
