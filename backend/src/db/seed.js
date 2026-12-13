import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createDemoUsers } from "../data/demoUsers.js";
import { getDateKey } from "../utils/date.js";

export const SEED_FILE = fileURLToPath(
  new URL("../../../database/seed.sql", import.meta.url),
);

export async function runSeed(
  pool,
  { file = SEED_FILE, today = getDateKey() } = {},
) {
  const sql = await readFile(file, "utf8");
  const client = await pool.connect();

  try {
    await client.query("begin");
    await client.query(sql, [today]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw new Error(`Seed failed: ${error.message}`, { cause: error });
  } finally {
    client.release();
  }

  const { rows } = await pool.query("select count(*)::int as count from tasks");
  return { count: rows[0].count, today };
}

export async function resetTasks(pool) {
  await pool.query("truncate table tasks restart identity cascade");
}

export async function resetAndSeed(pool, options) {
  await resetTasks(pool);
  return runSeed(pool, options);
}

export async function resetUsers(pool, { demoUsers = createDemoUsers() } = {}) {
  const ids = demoUsers.map((user) => user.id);

  await pool.query("delete from users where not (id = any($1::uuid[]))", [
    ids,
  ]);

  for (const user of demoUsers) {
    await pool.query(
      `insert into users (
         id, name, email, password_hash, role, created_at, updated_at
       ) values ($1, $2, lower($3), $4, $5, $6, $7)
       on conflict (id) do update set
         name = excluded.name,
         email = excluded.email,
         password_hash = excluded.password_hash,
         role = excluded.role,
         updated_at = now()`,
      [
        user.id,
        user.name,
        user.email,
        user.passwordHash,
        user.role,
        user.createdAt,
        user.updatedAt,
      ],
    );
  }
}

export async function resetDatabase(pool) {
  await resetUsers(pool);
  return resetAndSeed(pool);
}
