import { createPool } from "../src/db/pool.js";
import { createPostgresUserRepository } from "../src/repositories/postgresUserRepository.js";

const email = (process.argv[2] || "").trim().toLowerCase();

if (!email || email === "--help" || email === "-h") {
  console.log("Usage: npm run db:promote -- user@example.com");
  console.log(
    "Promotes an existing account to admin. Register the account first.",
  );
  process.exit(email ? 0 : 1);
}

const pool = createPool();
const userRepository = createPostgresUserRepository(pool);

try {
  const user = await userRepository.findByEmail(email);

  if (!user) {
    console.error(
      `No account found for ${email}. Register it through the app first, then run this command again.`,
    );
    process.exitCode = 1;
  } else if (user.role === "admin") {
    console.log(`${user.name} <${user.email}> is already an admin.`);
  } else {
    const updated = await userRepository.updateRole(user.id, "admin");
    console.log(`${updated.name} <${updated.email}> is now an admin.`);
  }
} catch (error) {
  console.error("Could not promote the account:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
