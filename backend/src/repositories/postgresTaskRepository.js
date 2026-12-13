import { getDateKey } from "../utils/date.js";

const PRIORITY_WEIGHT = { high: 0, medium: 1, low: 2 };

const COLUMNS = `
  id,
  user_id as "userId",
  title,
  description,
  status,
  priority,
  category,
  due_date::text as "dueDate",
  completed_at as "completedAt",
  created_at as "createdAt",
  updated_at as "updatedAt"
`;

const SORTS = {
  "due-asc": "due_date asc nulls last, created_at desc",
  "due-desc": "due_date desc nulls last, created_at desc",
  priority: `
    case priority
      when 'high' then ${PRIORITY_WEIGHT.high}
      when 'medium' then ${PRIORITY_WEIGHT.medium}
      else ${PRIORITY_WEIGHT.low}
    end asc,
    due_date asc nulls last,
    created_at desc
  `,
  newest: "created_at desc",
  oldest: "created_at asc",
};

const UPDATE_COLUMNS = {
  title: "title",
  description: "description",
  status: "status",
  priority: "priority",
  category: "category",
  dueDate: "due_date",
  completedAt: "completed_at",
  updatedAt: "updated_at",
};

function buildWhere(userId, filters = {}) {
  const {
    scope = "all",
    search = "",
    status,
    priority,
    category,
  } = filters;
  const clauses = ["user_id = $1"];
  const values = [userId];
  const today = getDateKey();

  if (scope === "today") {
    values.push(today);
    clauses.push(`due_date = $${values.length}`, "status <> 'done'");
  } else if (scope === "upcoming") {
    values.push(today);
    clauses.push(
      `due_date > $${values.length}`,
      "due_date is not null",
      "status <> 'done'",
    );
  } else if (scope === "completed") {
    clauses.push("status = 'done'");
  }

  if (status) {
    values.push(status);
    clauses.push(`status = $${values.length}`);
  }

  if (priority) {
    values.push(priority);
    clauses.push(`priority = $${values.length}`);
  }

  if (category) {
    values.push(category);
    clauses.push(`category = $${values.length}`);
  }

  const term = search.trim();
  if (term) {
    values.push(`%${term}%`);
    const placeholder = `$${values.length}`;
    clauses.push(
      `(title ilike ${placeholder} or description ilike ${placeholder} or category ilike ${placeholder})`,
    );
  }

  return {
    sql: `where ${clauses.join(" and ")}`,
    values,
  };
}

export function createPostgresTaskRepository(pool) {
  async function findAll(userId, filters = {}) {
    const { sql: whereSql, values } = buildWhere(userId, filters);
    const orderBy = SORTS[filters.sort] || SORTS["due-asc"];
    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;

    const countQuery = pool.query(
      `select count(*)::int as total from tasks ${whereSql}`,
      values,
    );
    const rowsQuery = pool.query(
      `select ${COLUMNS}
       from tasks
       ${whereSql}
       order by ${orderBy}
       limit $${values.length + 1}
       offset $${values.length + 2}`,
      [...values, limit, offset],
    );

    const [countResult, rowsResult] = await Promise.all([
      countQuery,
      rowsQuery,
    ]);

    return {
      tasks: rowsResult.rows,
      total: countResult.rows[0].total,
    };
  }

  async function findById(userId, id) {
    const { rows } = await pool.query(
      `select ${COLUMNS} from tasks where user_id = $1 and id = $2`,
      [userId, id],
    );
    return rows[0] || null;
  }

  async function create(userId, task) {
    const { rows } = await pool.query(
      `insert into tasks (
         user_id, title, description, status, priority, category,
         due_date, completed_at, created_at, updated_at
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       returning ${COLUMNS}`,
      [
        userId,
        task.title,
        task.description ?? "",
        task.status ?? "todo",
        task.priority ?? "medium",
        task.category ?? "Design",
        task.dueDate ?? null,
        task.completedAt ?? null,
        task.createdAt,
        task.updatedAt,
      ],
    );
    return rows[0] || null;
  }

  async function update(userId, id, changes) {
    const sets = [];
    const values = [userId];

    for (const [field, column] of Object.entries(UPDATE_COLUMNS)) {
      if (!(field in changes)) continue;
      values.push(changes[field]);
      sets.push(`${column} = $${values.length}`);
    }

    if (!sets.length) return findById(userId, id);

    values.push(id);
    const { rows } = await pool.query(
      `update tasks
       set ${sets.join(", ")}
       where user_id = $1 and id = $${values.length}
       returning ${COLUMNS}`,
      values,
    );
    return rows[0] || null;
  }

  async function remove(userId, id) {
    const result = await pool.query(
      "delete from tasks where user_id = $1 and id = $2",
      [userId, id],
    );
    return result.rowCount > 0;
  }

  async function stats(userId) {
    const today = getDateKey();
    const { rows } = await pool.query(
      `
      select
        count(*)::int as total,
        count(*) filter (where status = 'todo')::int as todo,
        count(*) filter (where status = 'in-progress')::int as "inProgress",
        count(*) filter (where status = 'done')::int as done,
        count(*) filter (
          where due_date < $1 and status <> 'done'
        )::int as overdue,
        count(*) filter (
          where due_date = $1 and status <> 'done'
        )::int as "dueToday"
      from tasks
      where user_id = $2
    `,
      [today, userId],
    );

    return toStats(rows[0]);
  }

  async function platformStats() {
    const today = getDateKey();
    const { rows } = await pool.query(
      `
      select
        count(*)::int as total,
        count(*) filter (where status = 'todo')::int as todo,
        count(*) filter (where status = 'in-progress')::int as "inProgress",
        count(*) filter (where status = 'done')::int as done,
        count(*) filter (
          where due_date < $1 and status <> 'done'
        )::int as overdue,
        count(*) filter (
          where due_date = $1 and status <> 'done'
        )::int as "dueToday"
      from tasks
    `,
      [today],
    );

    return toStats(rows[0]);
  }

  async function ownerCounts() {
    const { rows } = await pool.query(`
      select
        user_id as "userId",
        count(*)::int as "taskCount",
        count(*) filter (where status = 'done')::int as "completedCount"
      from tasks
      group by user_id
    `);
    return rows;
  }

  async function reset() {
    await pool.query("truncate table tasks restart identity cascade");
  }

  return {
    findAll,
    findById,
    create,
    update,
    remove,
    stats,
    platformStats,
    ownerCounts,
    reset,
  };
}

function toStats(row) {
  const done = row.done;
  const total = row.total;

  return {
    total,
    todo: row.todo,
    inProgress: row.inProgress,
    done,
    overdue: row.overdue,
    dueToday: row.dueToday,
    active: total - done,
    completionRate: total ? Math.round((done / total) * 100) : 0,
  };
}
