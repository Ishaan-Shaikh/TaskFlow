import { useCallback, useEffect, useMemo, useState } from "react";
import ConfirmDialog from "./ConfirmDialog";
import Icon from "./Icon";
import {
  deleteUser as deleteUserRequest,
  fetchAdminStats,
  fetchAdminUsers,
  updateUserRole,
} from "../services/adminApi";
import { getInitials } from "../utils/taskUtils";

const ROLE_FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "admin", label: "Admins" },
  { value: "member", label: "Members" },
];

function formatJoined(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export default function AdminDashboard({ user, notify }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [statsError, setStatsError] = useState("");
  const [usersError, setUsersError] = useState("");
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [isUsersLoading, setIsUsersLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isLoading = isStatsLoading || isUsersLoading;
  const error = statsError || usersError;

  useEffect(() => {
    let active = true;
    setIsStatsLoading(true);

    fetchAdminStats()
      .then((data) => {
        if (!active) return;
        setStats(data);
        setStatsError("");
      })
      .catch((loadError) => {
        if (!active) return;
        setStatsError(
          loadError?.message || "Could not load platform statistics.",
        );
      })
      .finally(() => {
        if (active) setIsStatsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let active = true;
    setIsUsersLoading(true);

    const delay = search.trim() || role !== "all" ? 250 : 0;
    const timer = window.setTimeout(() => {
      fetchAdminUsers({
        search,
        role: role === "all" ? undefined : role,
      })
        .then((body) => {
          if (!active) return;
          setUsers(body.data);
          setMeta(body.meta);
          setUsersError("");
        })
        .catch((loadError) => {
          if (!active) return;
          setUsersError(loadError?.message || "Could not load user accounts.");
        })
        .finally(() => {
          if (active) setIsUsersLoading(false);
        });
    }, delay);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, role, refreshKey]);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleRoleChange = useCallback(
    async (target) => {
      const nextRole = target.role === "admin" ? "member" : "admin";
      setBusyId(target.id);

      try {
        const updated = await updateUserRole(target.id, nextRole);
        setUsers((current) =>
          current.map((entry) =>
            entry.id === updated.id ? { ...entry, ...updated } : entry,
          ),
        );
        setRefreshKey((current) => current + 1);
        notify(
          nextRole === "admin"
            ? `${updated.name} is now an admin.`
            : `${updated.name} is now a member.`,
        );
      } catch (updateError) {
        notify(updateError?.message || "Could not update that account.");
      } finally {
        setBusyId(null);
      }
    },
    [notify],
  );

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;

    try {
      await deleteUserRequest(deleteTarget.id);
      setUsers((current) =>
        current.filter((entry) => entry.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      setRefreshKey((current) => current + 1);
      notify(`${deleteTarget.name}'s account was deleted.`);
    } catch (deleteError) {
      notify(deleteError?.message || "Could not delete that account.");
      throw deleteError;
    }
  }, [deleteTarget, notify]);

  const statCards = useMemo(() => {
    if (!stats) return [];

    return [
      {
        label: "Total users",
        value: stats.users.total,
        detail: `${pluralize(stats.users.newThisWeek, "new account")} this week`,
        icon: "users",
        tone: "violet",
      },
      {
        label: "Administrators",
        value: stats.users.admins,
        detail: `${pluralize(stats.users.members, "member")} on the platform`,
        icon: "shield",
        tone: "blue",
      },
      {
        label: "Tasks on platform",
        value: stats.tasks.total,
        detail: `${stats.tasks.active} active · ${stats.tasks.overdue} overdue`,
        icon: "activity",
        tone: "rose",
      },
      {
        label: "Completion",
        value: `${stats.tasks.completionRate}%`,
        detail: `${stats.tasks.done} of ${stats.tasks.total} tasks done`,
        icon: "check-circle",
        tone: "green",
        progress: stats.tasks.completionRate,
      },
    ];
  }, [stats]);

  return (
    <section className="admin-page" aria-labelledby="admin-title">
      <header className="admin-header">
        <div>
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            Platform oversight
          </p>
          <h1 id="admin-title">Admin console</h1>
          <p>
            Review activity across every workspace, adjust account roles, and
            keep the platform tidy. Signed in as{" "}
            <strong>{user?.name || "an administrator"}</strong>.
          </p>
        </div>
        <button
          type="button"
          className="button button--ghost admin-refresh"
          onClick={refresh}
          disabled={isLoading}
        >
          <Icon name="refresh" size={16} />
          {isLoading ? "Refreshing…" : "Refresh data"}
        </button>
      </header>

      {error && (
        <div className="data-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="data-banner__retry"
            onClick={refresh}
            disabled={isLoading}
          >
            {isLoading ? "Retrying…" : "Retry"}
          </button>
        </div>
      )}

      {stats ? (
        <section
          className={`stats-grid admin-stats${
            isStatsLoading ? " is-refreshing" : ""
          }`}
          aria-label="Platform summary"
          aria-busy={isStatsLoading}
        >
          {statCards.map((card) => (
            <article
              key={card.label}
              className={`stat-card stat-card--${card.tone}`}
            >
              <div className="stat-card__top">
                <span className="stat-card__label">{card.label}</span>
                <span className="stat-card__icon">
                  <Icon name={card.icon} size={19} />
                </span>
              </div>
              <strong className="stat-card__value">{card.value}</strong>
              <div className="stat-card__bottom">
                <span>{card.detail}</span>
                {typeof card.progress === "number" && (
                  <span className="stat-card__bar" aria-hidden="true">
                    <span style={{ width: `${card.progress}%` }} />
                  </span>
                )}
              </div>
            </article>
          ))}
        </section>
      ) : (
        isStatsLoading && (
          <div className="admin-loading" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            Loading platform statistics…
          </div>
        )
      )}

      <div className="admin-grid">
        <section
          className="admin-panel admin-panel--users"
          aria-labelledby="admin-users-title"
          aria-busy={isUsersLoading}
        >
          <header className="admin-panel__header">
            <div className="admin-panel__title">
              <h2 id="admin-users-title">User accounts</h2>
              <span className="count-pill">{meta?.total ?? users.length}</span>
            </div>
            <p>Promote trusted teammates or remove accounts and their tasks.</p>
          </header>

          <div className="admin-toolbar">
            <label className="admin-search">
              <Icon name="search" size={16} />
              <span className="sr-only">Search user accounts</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email…"
              />
            </label>

            <div
              className="admin-role-filter"
              role="group"
              aria-label="Filter by role"
            >
              {ROLE_FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={role === item.value ? "is-active" : ""}
                  aria-pressed={role === item.value}
                  onClick={() => setRole(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {isUsersLoading && users.length === 0 ? (
            <div className="admin-loading" role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              Loading user accounts…
            </div>
          ) : users.length === 0 ? (
            <div className="admin-empty">
              <span className="admin-empty__icon">
                <Icon name="users" size={22} />
              </span>
              <h3>No accounts match this view</h3>
              <p>Try a different search term or role filter.</p>
            </div>
          ) : (
            <div
              className={`admin-table-wrap${
                isUsersLoading ? " is-loading" : ""
              }`}
            >
              <table className="admin-table">
                <caption className="sr-only">
                  User accounts with roles, task totals, and actions
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Account</th>
                    <th scope="col">Role</th>
                    <th scope="col">Tasks</th>
                    <th scope="col" className="admin-joined">
                      Joined
                    </th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((entry) => {
                    const isSelf = entry.id === user?.id;
                    const isBusy = busyId === entry.id;
                    const nextRole =
                      entry.role === "admin" ? "member" : "admin";

                    return (
                      <tr key={entry.id} className={isSelf ? "is-self" : ""}>
                        <td>
                          <div className="admin-user">
                            <span className="avatar avatar--xs">
                              {getInitials(entry.name)}
                            </span>
                            <span className="admin-user__copy">
                              <strong>
                                {entry.name}
                                {isSelf && (
                                  <span className="you-pill">You</span>
                                )}
                              </strong>
                              <span>{entry.email}</span>
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`role-pill role-pill--${entry.role}`}>
                            {entry.role}
                          </span>
                        </td>
                        <td>
                          <span className="admin-task-count">
                            {entry.taskCount ?? 0}
                            <small>
                              {entry.taskCount === 1 ? " task" : " tasks"}
                            </small>
                          </span>
                        </td>
                        <td className="admin-joined">
                          {formatJoined(entry.createdAt)}
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-role-action"
                              onClick={() => handleRoleChange(entry)}
                              disabled={isSelf || Boolean(busyId)}
                              title={
                                isSelf
                                  ? "You cannot change your own role"
                                  : `Make ${entry.name} ${nextRole}`
                              }
                            >
                              {isBusy
                                ? "Saving…"
                                : entry.role === "admin"
                                  ? "Make member"
                                  : "Make admin"}
                            </button>
                            <button
                              type="button"
                              className="icon-button icon-button--small icon-button--danger"
                              onClick={() => setDeleteTarget(entry)}
                              disabled={isSelf || Boolean(busyId)}
                              aria-label={`Delete ${entry.name}`}
                              title={
                                isSelf
                                  ? "You cannot delete your own account"
                                  : `Delete ${entry.name}`
                              }
                            >
                              <Icon name="trash" size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="admin-panel admin-panel--top">
          <header className="admin-panel__header">
            <div className="admin-panel__title">
              <h2>Most active members</h2>
            </div>
            <p>The five accounts with the most tasks across the platform.</p>
          </header>

          {stats?.topUsers?.length ? (
            <ol className="top-users">
              {stats.topUsers.map((entry, index) => {
                const rate = entry.taskCount
                  ? Math.round((entry.completedCount / entry.taskCount) * 100)
                  : 0;

                return (
                  <li key={entry.id} className="top-user">
                    <span className="top-user__rank">{index + 1}</span>
                    <span className="avatar avatar--xs">
                      {getInitials(entry.name)}
                    </span>
                    <span className="top-user__copy">
                      <strong>{entry.name}</strong>
                      <span>
                        {pluralize(entry.taskCount, "task")} · {rate}% done
                      </span>
                      <span className="top-user__bar" aria-hidden="true">
                        <span style={{ width: `${rate}%` }} />
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : isStatsLoading ? (
            <div className="admin-loading" role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              Loading activity…
            </div>
          ) : (
            <p className="admin-empty-copy">
              No task activity yet. Members will appear here as they add work.
            </p>
          )}

          <div className="admin-guardrail">
            <Icon name="shield" size={17} />
            <p>
              Admins cannot change or delete their own account, and the platform
              always keeps at least one administrator.
            </p>
          </div>
        </aside>
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this account?"
          description={`${deleteTarget.name} (${deleteTarget.email}) and all of their tasks will be permanently removed. This action can’t be undone.`}
          cancelLabel="Keep account"
          confirmLabel="Delete account"
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </section>
  );
}
