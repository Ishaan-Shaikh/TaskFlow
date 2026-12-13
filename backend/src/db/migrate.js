import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MIGRATIONS_DIR = fileURLToPath(
  new URL("../../../database/migrations", import.meta.url),
);

// Serializes migrations when several instances boot at the same time.
const MIGRATION_LOCK_ID = 20261214;

async function ensureMigrationsTable(client) {
  await client.query(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `);
}

export async function runMigrations(
  pool,
  { dir = MIGRATIONS_DIR, logger = console } = {},
) {
  const client = await pool.connect();
  let locked = false;

  try {
    await client.query("select pg_advisory_lock($1)", [MIGRATION_LOCK_ID]);
    locked = true;
    await ensureMigrationsTable(client);

    const files = (await readdir(dir))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    const applied = new Set(
      (
        await client.query("select name from schema_migrations order by name")
      ).rows.map((row) => row.name),
    );

    const newlyApplied = [];

    for (const file of files) {
      if (applied.has(file)) continue;

      const sql = await readFile(path.join(dir, file), "utf8");

      try {
        await client.query("begin");
        await client.query(sql);
        await client.query(
          "insert into schema_migrations (name) values ($1)",
          [file],
        );
        await client.query("commit");
      } catch (error) {
        await client.query("rollback").catch(() => {});
        throw new Error(`Migration ${file} failed: ${error.message}`, {
          cause: error,
        });
      }

      newlyApplied.push(file);
      logger.log?.(`Applied migration ${file}`);
    }

    if (!newlyApplied.length) logger.log?.("Database schema is up to date");
    return { applied: newlyApplied, files: files.length };
  } finally {
    if (locked) {
      await client
        .query("select pg_advisory_unlock($1)", [MIGRATION_LOCK_ID])
        .catch(() => {});
    }
    client.release();
  }
}
