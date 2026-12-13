import { createPool } from "../src/db/pool.js";
import { resetAndSeed, runSeed } from "../src/db/seed.js";

const shouldReset = process.argv.includes("--reset");
const pool = createPool();

try {
  const result = shouldReset
    ? await resetAndSeed(pool)
    : await runSeed(pool);

  console.log(
    `Seed complete${shouldReset ? " (tasks reset first)" : ""}. ${
      result.count
    } tasks in the database.`,
  );
} catch (error) {
  console.error("Seed failed:", error.message);
  if (error.cause) console.error(error.cause);
  process.exitCode = 1;
} finally {
  await pool.end();
}
