import { createPool } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";

const pool = createPool();

try {
  const result = await runMigrations(pool);
  console.log(
    `Migrations complete: ${result.applied.length} applied, ${result.files} total.`,
  );
} catch (error) {
  console.error("Migration failed:", error.message);
  if (error.cause) console.error(error.cause);
  process.exitCode = 1;
} finally {
  await pool.end();
}
