const COLUMNS = `
  id,
  name,
  email,
  password_hash as "passwordHash",
  role,
  created_at as "createdAt",
  updated_at as "updatedAt"
`;

const USER_LIST_COLUMNS = `
  id,
  name,
  email,
  role,
  created_at as "createdAt",
  updated_at as "updatedAt"
`;

export function createPostgresUserRepository(pool) {
  async function findByEmail(email) {
    const { rows } = await pool.query(
      `select ${COLUMNS} from users where lower(email) = lower($1)`,
      [email],
    );
    return rows[0] || null;
  }

  async function findById(id) {
    const { rows } = await pool.query(
      `select ${COLUMNS} from users where id = $1`,
      [id],
    );
    return rows[0] || null;
  }

  async function create(user) {
    const { rows } = await pool.query(
      `insert into users (id, name, email, password_hash, role, created_at, updated_at)
       values (coalesce($1::uuid, gen_random_uuid()), $2, lower($3), $4, $5, $6, $7)
       returning ${COLUMNS}`,
      [
        user.id ?? null,
        user.name,
        user.email,
        user.passwordHash,
        user.role ?? "member",
        user.createdAt ?? new Date().toISOString(),
        user.updatedAt ?? new Date().toISOString(),
      ],
    );
    return rows[0] || null;
  }

  async function updateRole(id, role) {
    const { rows } = await pool.query(
      `update users set role = $2 where id = $1 returning ${COLUMNS}`,
      [id, role],
    );
    return rows[0] || null;
  }

  async function remove(id) {
    const result = await pool.query("delete from users where id = $1", [id]);
    return result.rowCount > 0;
  }

  async function list({ search = "", role, limit = 20, offset = 0 } = {}) {
    const clauses = [];
    const values = [];

    if (role) {
      values.push(role);
      clauses.push(`role = $${values.length}`);
    }

    const term = search.trim();
    if (term) {
      values.push(`%${term}%`);
      const placeholder = `$${values.length}`;
      clauses.push(`(name ilike ${placeholder} or email ilike ${placeholder})`);
    }

    const where = clauses.length ? `where ${clauses.join(" and ")}` : "";

    const countQuery = pool.query(
      `select count(*)::int as total from users ${where}`,
      values,
    );
    const rowsQuery = pool.query(
      `select ${USER_LIST_COLUMNS}
       from users
       ${where}
       order by created_at desc
       limit $${values.length + 1}
       offset $${values.length + 2}`,
      [...values, limit, offset],
    );

    const [countResult, rowsResult] = await Promise.all([
      countQuery,
      rowsQuery,
    ]);

    return {
      users: rowsResult.rows,
      total: countResult.rows[0].total,
    };
  }

  async function stats() {
    const { rows } = await pool.query(`
      select
        count(*)::int as total,
        count(*) filter (where role = 'admin')::int as admins,
        count(*) filter (where role = 'member')::int as members,
        count(*) filter (
          where created_at >= now() - interval '7 days'
        )::int as "newThisWeek"
      from users
    `);
    return rows[0];
  }

  async function reset(demoUsers = []) {
    await pool.query(
      "delete from users where not (id = any($1::uuid[]))",
      [demoUsers.map((user) => user.id)],
    );

    for (const user of demoUsers) {
      await pool.query(
        `insert into users (id, name, email, password_hash, role, created_at, updated_at)
         values ($1, $2, lower($3), $4, $5, $6, $7)
         on conflict (id) do update set
           name = excluded.name,
           email = excluded.email,
           password_hash = excluded.password_hash,
           role = excluded.role`,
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

  return {
    findByEmail,
    findById,
    create,
    updateRole,
    remove,
    list,
    stats,
    reset,
  };
}
