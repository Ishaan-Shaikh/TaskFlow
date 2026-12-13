import Icon from "./Icon";
import { getInitials } from "../utils/taskUtils";

export default function Topbar({
  title,
  section = "Workspace",
  user,
  search,
  onSearchChange,
  searchRef,
  theme,
  onToggleTheme,
  onOpenSidebar,
  onCreateTask,
  showSearch = true,
  showCreate = true,
}) {
  const isAdmin = user?.role === "admin";

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-button topbar__menu"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          aria-controls="sidebar"
        >
          <Icon name="menu" />
        </button>
        <div className="breadcrumbs" aria-label="Breadcrumb">
          <span>{section}</span>
          <Icon name="chevron-right" size={14} />
          <strong>{title}</strong>
        </div>
      </div>

      {showSearch && (
        <label className="header-search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search tasks</span>
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search tasks, categories…"
          />
          <kbd>/</kbd>
        </label>
      )}

      <div className="topbar__actions">
        <button
          type="button"
          className="icon-button theme-toggle"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>

        {showCreate && (
          <>
            <span className="topbar__divider" aria-hidden="true" />
            <button
              type="button"
              className="button button--primary topbar__add"
              onClick={() => onCreateTask("todo")}
            >
              <Icon name="plus" size={18} strokeWidth={2.2} />
              <span>New task</span>
            </button>
          </>
        )}

        <span className="topbar__divider" aria-hidden="true" />

        <div
          className="topbar__user"
          title={user ? `${user.name} · ${user.email}` : undefined}
        >
          <span className="avatar avatar--topbar">
            {getInitials(user?.name || "TaskFlow User")}
          </span>
          <span className="topbar__user-copy">
            <strong>{user?.name || "TaskFlow user"}</strong>
            <span>{isAdmin ? "Administrator" : "Member"}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
