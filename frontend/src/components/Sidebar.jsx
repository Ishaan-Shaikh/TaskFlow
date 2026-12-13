import Icon from "./Icon";
import {
  CATEGORIES,
  getDateKey,
  getInitials,
} from "../utils/taskUtils";

const navItems = [
  { scope: "all", label: "Overview", icon: "grid" },
  { scope: "today", label: "Due today", icon: "clock" },
  { scope: "upcoming", label: "Upcoming", icon: "calendar" },
  { scope: "completed", label: "Completed", icon: "check-circle" },
];

export default function Sidebar({
  tasks,
  user,
  isAdmin,
  page,
  scope,
  category,
  onSelectPage,
  onSelectScope,
  onSelectCategory,
  onLogout,
  open,
  onClose,
}) {
  const today = getDateKey();
  const completed = tasks.filter((task) => task.status === "done").length;
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;
  const role = user?.role === "admin" ? "admin" : "member";

  const counts = {
    all: tasks.length,
    today: tasks.filter(
      (task) => task.dueDate === today && task.status !== "done",
    ).length,
    upcoming: tasks.filter(
      (task) =>
        task.dueDate && task.dueDate > today && task.status !== "done",
    ).length,
    completed,
  };

  const handleScope = (nextScope) => {
    onSelectPage("tasks");
    onSelectScope(nextScope);
    onClose();
  };

  const handleCategory = (nextCategory) => {
    onSelectPage("tasks");
    onSelectCategory(nextCategory);
    onClose();
  };

  const handleAdmin = () => {
    onSelectPage("admin");
    onClose();
  };

  return (
    <aside
      id="sidebar"
      className={`sidebar${open ? " is-open" : ""}`}
      aria-label="Workspace navigation"
    >
      <div className="sidebar__header">
        <button
          type="button"
          className="brand"
          onClick={() => handleScope("all")}
          aria-label="TaskFlow overview"
        >
          <span className="brand__mark">
            <Icon name="check" size={19} strokeWidth={2.8} />
          </span>
          <span className="brand__name">TaskFlow</span>
        </button>
        <button
          type="button"
          className="icon-button sidebar__close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <Icon name="x" />
        </button>
      </div>

      <div className="sidebar__scroll">
        <p className="sidebar__label">Workspace</p>
        <nav className="sidebar__nav">
          {navItems.map((item) => {
            const isActive =
              page === "tasks" &&
              scope === item.scope &&
              (category === "all" || item.scope !== "all");
            return (
              <button
                key={item.scope}
                type="button"
                className={`nav-item${isActive ? " is-active" : ""}`}
                onClick={() => handleScope(item.scope)}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon name={item.icon} size={19} />
                <span>{item.label}</span>
                <span className="nav-item__count">{counts[item.scope]}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar__section-heading">
          <p className="sidebar__label">Categories</p>
          {category !== "all" && (
            <button
              type="button"
              className="sidebar__clear"
              onClick={() => handleCategory("all")}
            >
              Clear
            </button>
          )}
        </div>
        <nav className="sidebar__nav sidebar__nav--categories">
          <button
            type="button"
            className={`nav-item nav-item--category${
              page === "tasks" && category === "all" ? " is-active" : ""
            }`}
            onClick={() => handleCategory("all")}
          >
            <span className="category-dot category-dot--all">
              <Icon name="folder" size={11} />
            </span>
            <span>All categories</span>
            <span className="nav-item__count">{tasks.length}</span>
          </button>
          {CATEGORIES.map((item) => {
            const count = tasks.filter(
              (task) => task.category === item.name,
            ).length;
            return (
              <button
                key={item.name}
                type="button"
                className={`nav-item nav-item--category${
                  page === "tasks" && category === item.name ? " is-active" : ""
                }`}
                onClick={() => handleCategory(item.name)}
              >
                <span
                  className="category-dot"
                  style={{ "--category-color": item.color }}
                />
                <span>{item.name}</span>
                <span className="nav-item__count">{count}</span>
              </button>
            );
          })}
        </nav>

        {isAdmin && (
          <>
            <div className="sidebar__section-heading">
              <p className="sidebar__label">Administration</p>
            </div>
            <nav className="sidebar__nav">
              <button
                type="button"
                className={`nav-item${
                  page === "admin" ? " is-active" : ""
                }`}
                onClick={handleAdmin}
                aria-current={page === "admin" ? "page" : undefined}
              >
                <Icon name="shield" size={19} />
                <span>Admin console</span>
                <span className="nav-item__badge">Admin</span>
              </button>
            </nav>
          </>
        )}

        <div className="focus-card">
          <div className="focus-card__top">
            <span className="focus-card__icon">
              <Icon name="sparkles" size={17} />
            </span>
            <span>{progress}%</span>
          </div>
          <p className="focus-card__title">Weekly progress</p>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Tasks completed"
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className="focus-card__meta">
            {completed} of {tasks.length} tasks complete
          </p>
        </div>
      </div>

      <div className="sidebar__user">
        <span className="avatar avatar--light">
          {getInitials(user?.name || "TaskFlow User")}
        </span>
        <span className="sidebar__user-copy">
          <strong>
            {user?.name || "TaskFlow user"}
            <span className={`role-pill role-pill--${role}`}>
              {role === "admin" ? "Admin" : "Member"}
            </span>
          </strong>
          <span>{user?.email || "Signed in"}</span>
        </span>
        <button
          type="button"
          className="icon-button sidebar__logout"
          onClick={onLogout}
          aria-label="Sign out"
          title="Sign out"
        >
          <Icon name="log-out" size={17} />
        </button>
      </div>
    </aside>
  );
}
