import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { createContainer } from "./container.js";
import { runMigrations } from "./db/migrate.js";
import { pool } from "./db/pool.js";
import { runSeed } from "./db/seed.js";

const container = createContainer();

if (env.repository === "postgres") {
  try {
    await pool.query("select 1");
    console.log("PostgreSQL connection verified");

    if (env.dbAutoMigrate) {
      const { applied, files } = await runMigrations(pool);
      if (applied.length) {
        console.log(`Applied ${applied.length} of ${files} migrations`);
      }
    }

    if (env.dbAutoSeed) {
      const { count } = await runSeed(pool);
      console.log(`Demo seed ensured (${count} tasks present)`);
    }
  } catch (error) {
    console.error(
      "Unable to prepare PostgreSQL. Check DATABASE_URL, migrations, and that the database is running.",
      error.message,
    );
    process.exit(1);
  }
}

const app = createApp(container);

const server = app.listen(env.port, () => {
  console.log(
    `TaskFlow API listening on http://localhost:${env.port} (${env.nodeEnv}, ${env.repository})`,
  );
});

server.on("error", (error) => {
  console.error("Failed to start TaskFlow API", error);
  process.exitCode = 1;
});

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`\n${signal} received. Closing HTTP server…`);

  const forceExit = setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10_000);
  forceExit.unref();

  server.close(async (error) => {
    try {
      await container.close();
    } catch (closeError) {
      console.error("Error while closing the database pool", closeError);
    }

    if (error) {
      console.error("Error while closing the HTTP server", error);
      process.exit(1);
    }

    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection", reason);
});
