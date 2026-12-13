import pg from "pg";
import { runMigrations } from "../src/db/migrate.js";
import { resetDatabase } from "../src/db/seed.js";

export async function ensureDatabase(url) {
  const target = new URL(url);
  const databaseName = decodeURIComponent(
    target.pathname.replace(/^\//, ""),
  );

  if (!databaseName) {
    throw new Error("TEST_DATABASE_URL must include a database name");
  }

  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(databaseName)) {
    throw new Error(
      `Refusing to create database with unsafe name "${databaseName}"`,
    );
  }

  const maintenanceUrl = new URL(url);
  maintenanceUrl.pathname = "/postgres";

  const client = new pg.Client({
    connectionString: maintenanceUrl.toString(),
  });

  await client.connect();

  try {
    const existing = await client.query(
      "select 1 from pg_database where datname = $1",
      [databaseName],
    );

    if (existing.rowCount === 0) {
      await client.query(`create database "${databaseName}"`);
    }
  } finally {
    await client.end();
  }
}

export async function prepareTestDatabase(url) {
  await ensureDatabase(url);

  const pool = new pg.Pool({ connectionString: url });

  try {
    await runMigrations(pool, { logger: { log() {} } });
    await resetDatabase(pool);
  } catch (error) {
    await pool.end();
    throw error;
  }

  return pool;
}
