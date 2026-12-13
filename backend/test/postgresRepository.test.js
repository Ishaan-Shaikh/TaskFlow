import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { DEMO_USER_IDS } from "../src/data/demoUsers.js";
import { resetDatabase } from "../src/db/seed.js";
import { createPostgresTaskRepository } from "../src/repositories/postgresTaskRepository.js";
import { createPostgresUserRepository } from "../src/repositories/postgresUserRepository.js";
import { getDateOffset } from "../src/utils/date.js";
import { prepareTestDatabase } from "../test-utils/testDatabase.js";

const url = process.env.TEST_DATABASE_URL;

describe(
  "PostgreSQL repositories",
  {
    skip: url ? false : "Set TEST_DATABASE_URL to run database integration tests",
  },
  () => {
    let pool;
    let tasks;
    let users;

    before(async () => {
      pool = await prepareTestDatabase(url);
      tasks = createPostgresTaskRepository(pool);
      users = createPostgresUserRepository(pool);
    });

    beforeEach(async () => {
      await resetDatabase(pool);
    });

    after(async () => {
      await pool.end();
    });

    test("findAll scopes rows to the owner with filters and pagination", async () => {
      const all = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "all",
        sort: "due-asc",
        limit: 50,
        offset: 0,
      });

      assert.equal(all.total, 12);
      assert.equal(all.tasks.length, 12);
      assert.equal(all.tasks[0].title, "Share the team retro notes");
      assert.match(all.tasks[0].dueDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(
        all.tasks.every((task) => task.userId === DEMO_USER_IDS.member),
      );

      const adminTasks = await tasks.findAll(DEMO_USER_IDS.admin, {
        scope: "all",
        sort: "due-asc",
        limit: 50,
        offset: 0,
      });
      assert.equal(adminTasks.total, 0);

      const completed = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "completed",
        sort: "due-asc",
        limit: 50,
        offset: 0,
      });
      assert.equal(completed.total, 3);
      assert.ok(completed.tasks.every((task) => task.status === "done"));

      const developmentHigh = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "all",
        category: "Development",
        priority: "high",
        sort: "due-asc",
        limit: 50,
        offset: 0,
      });
      assert.equal(developmentHigh.total, 3);

      const search = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "all",
        search: "accessibility",
        sort: "due-asc",
        limit: 50,
        offset: 0,
      });
      assert.equal(search.total, 1);
      assert.equal(
        search.tasks[0].title,
        "Ship navigation accessibility fixes",
      );

      const today = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "today",
        sort: "due-asc",
        limit: 50,
        offset: 0,
      });
      assert.equal(today.total, 1);

      const upcoming = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "upcoming",
        sort: "due-asc",
        limit: 50,
        offset: 0,
      });
      assert.equal(upcoming.total, 7);

      const page = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "all",
        sort: "priority",
        limit: 5,
        offset: 5,
      });
      assert.equal(page.total, 12);
      assert.equal(page.tasks.length, 5);

      const highest = await tasks.findAll(DEMO_USER_IDS.member, {
        scope: "all",
        sort: "priority",
        limit: 4,
        offset: 0,
      });
      assert.equal(highest.total, 12);
      assert.ok(highest.tasks.every((task) => task.priority === "high"));
    });

    test("owner and platform stats match the dashboard totals", async () => {
      const stats = await tasks.stats(DEMO_USER_IDS.member);
      const expected = {
        total: 12,
        todo: 6,
        inProgress: 3,
        done: 3,
        overdue: 1,
        dueToday: 1,
        active: 9,
        completionRate: 25,
      };

      assert.deepEqual(stats, expected);
      assert.deepEqual(await tasks.platformStats(), expected);

      const adminStats = await tasks.stats(DEMO_USER_IDS.admin);
      assert.equal(adminStats.total, 0);
      assert.equal(adminStats.completionRate, 0);

      const counts = await tasks.ownerCounts();
      assert.equal(counts.length, 1);
      assert.deepEqual(counts[0], {
        userId: DEMO_USER_IDS.member,
        taskCount: 12,
        completedCount: 3,
      });
    });

    test("create, update, and delete are owner-scoped", async () => {
      const now = new Date().toISOString();
      const created = await tasks.create(DEMO_USER_IDS.member, {
        title: "Postgres task",
        description: "Verify the SQL repository.",
        status: "todo",
        priority: "high",
        category: "Development",
        dueDate: getDateOffset(2),
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      });

      assert.match(created.id, /^[0-9a-f-]{36}$/);
      assert.equal(created.userId, DEMO_USER_IDS.member);
      assert.equal(created.dueDate, getDateOffset(2));
      assert.equal(created.completedAt, null);

      assert.equal(
        await tasks.findById(DEMO_USER_IDS.admin, created.id),
        null,
      );
      assert.equal(
        await tasks.update(DEMO_USER_IDS.admin, created.id, {
          title: "Hijacked",
        }),
        null,
      );
      assert.equal(
        await tasks.remove(DEMO_USER_IDS.admin, created.id),
        false,
      );

      const completedAt = new Date().toISOString();
      const done = await tasks.update(DEMO_USER_IDS.member, created.id, {
        status: "done",
        completedAt,
        updatedAt: completedAt,
      });

      assert.equal(done.status, "done");
      assert.ok(done.completedAt);

      const reopened = await tasks.update(DEMO_USER_IDS.member, created.id, {
        status: "todo",
        completedAt: null,
        updatedAt: new Date().toISOString(),
      });
      assert.equal(reopened.completedAt, null);

      assert.equal(
        await tasks.remove(DEMO_USER_IDS.member, created.id),
        true,
      );
      assert.equal(
        await tasks.findById(DEMO_USER_IDS.member, created.id),
        null,
      );
      assert.equal(
        await tasks.remove(DEMO_USER_IDS.member, created.id),
        false,
      );
    });

    test("findById returns null for unknown or unowned ids", async () => {
      const unknown = await tasks.findById(
        DEMO_USER_IDS.member,
        "10000000-0000-4000-8000-000000000099",
      );
      assert.equal(unknown, null);

      const unowned = await tasks.findById(
        DEMO_USER_IDS.admin,
        "10000000-0000-4000-8000-000000000001",
      );
      assert.equal(unowned, null);
    });

    test("user repository handles lookups, listing, roles, and stats", async () => {
      const alex = await users.findByEmail("ALEX@TASKFLOW.DEV");
      assert.equal(alex.id, DEMO_USER_IDS.member);
      assert.equal(alex.role, "member");
      assert.match(alex.passwordHash, /^\$2[aby]\$/);

      assert.equal(await users.findByEmail("missing@example.com"), null);

      const all = await users.list({ limit: 20, offset: 0 });
      assert.equal(all.total, 2);
      assert.equal(all.users.length, 2);
      assert.equal(all.users[0].passwordHash, undefined);

      const admins = await users.list({ role: "admin" });
      assert.equal(admins.total, 1);
      assert.equal(admins.users[0].email, "admin@taskflow.dev");

      const search = await users.list({ search: "alex" });
      assert.equal(search.total, 1);

      const stats = await users.stats();
      assert.deepEqual(stats, {
        total: 2,
        admins: 1,
        members: 1,
        newThisWeek: 2,
      });

      const now = new Date().toISOString();
      const created = await users.create({
        name: "Robin Member",
        email: "Robin@Example.com",
        passwordHash: alex.passwordHash,
        role: "member",
        createdAt: now,
        updatedAt: now,
      });
      assert.equal(created.email, "robin@example.com");

      const promoted = await users.updateRole(created.id, "admin");
      assert.equal(promoted.role, "admin");

      assert.equal(await users.remove(created.id), true);
      assert.equal(await users.findById(created.id), null);
    });
  },
);
