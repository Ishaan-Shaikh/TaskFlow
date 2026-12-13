import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AdminDashboard from "./components/AdminDashboard";
import AuthScreen from "./components/AuthScreen";
import ConfirmDialog from "./components/ConfirmDialog";
import EmptyState from "./components/EmptyState";
import Icon from "./components/Icon";
import Sidebar from "./components/Sidebar";
import StatsGrid from "./components/StatsGrid";
import TaskBoard from "./components/TaskBoard";
import TaskList from "./components/TaskList";
import TaskModal from "./components/TaskModal";
import Toast from "./components/Toast";
import Topbar from "./components/Topbar";
import { useAuth } from "./hooks/useAuth";
import { useTasks } from "./hooks/useTasks";
import { useTheme } from "./hooks/useTheme";
import {
  filterTasks,
  getDateKey,
  getGreeting,
  getStatusMeta,
  isOverdue,
} from "./utils/taskUtils";

const scopeTitles = {
  all: "All tasks",
  today: "Due today",
  upcoming: "Upcoming",
  completed: "Completed",
};

export default function App() {
  const { status, isAuthenticated } = useAuth();

  if (status === "loading") return <AppSplash />;
  if (!isAuthenticated) return <AuthScreen />;

  return <Workspace />;
}

function AppSplash() {
  return (
    <div className="app-splash" role="status" aria-live="polite">
      <span className="app-splash__mark">
        <Icon name="check" size={24} strokeWidth={2.8} />
      </span>
      <div className="app-splash__copy">
        <strong>TaskFlow</strong>
        <span>Restoring your workspace…</span>
      </div>
      <span className="spinner" aria-hidden="true" />
    </div>
  );
}

function Workspace() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    tasks,
    isLoading,
    error,
    refresh,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    toggleTaskComplete,
  } = useTasks();

  const [page, setPage] = useState("tasks");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scope, setScope] = useState("all");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("due-asc");
  const [view, setView] = useState("board");
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const searchRef = useRef(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    if (page === "admin" && !isAdmin) setPage("tasks");
  }, [page, isAdmin]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        document.activeElement?.isContentEditable;

      if (event.key === "/" && !isTyping && page === "tasks") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape" && sidebarOpen) {
        setSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen, page]);

  useEffect(() => {
    if (!sidebarOpen || window.innerWidth > 1024) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  useEffect(() => {
    return () => window.clearTimeout(toastTimer.current);
  }, []);

  const notify = useCallback((message) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const visibleTasks = useMemo(
    () =>
      filterTasks(tasks, {
        scope,
        category,
        priority,
        search,
        sort,
      }),
    [tasks, scope, category, priority, search, sort],
  );

  const hasFilters =
    scope !== "all" ||
    category !== "all" ||
    priority !== "all" ||
    search.trim() !== "";

  const today = getDateKey();
  const dueToday = tasks.filter(
    (task) => task.dueDate === today && task.status !== "done",
  ).length;
  const overdue = tasks.filter(isOverdue).length;
  const greeting = getGreeting();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const title =
    category !== "all"
      ? `${category} tasks`
      : scopeTitles[scope] || "All tasks";

  const clearFilters = useCallback(() => {
    setScope("all");
    setCategory("all");
    setPriority("all");
    setSearch("");
  }, []);

  const handleSelectPage = useCallback((nextPage) => {
    setPage(nextPage);
    setSidebarOpen(false);
  }, []);

  const handleSelectScope = useCallback((nextScope) => {
    setPage("tasks");
    setScope(nextScope);
    setCategory("all");
  }, []);

  const handleSelectCategory = useCallback((nextCategory) => {
    setPage("tasks");
    setCategory(nextCategory);
    if (nextCategory !== "all") setScope("all");
  }, []);

  const handleLogout = useCallback(() => {
    logout();
  }, [logout]);

  const openCreate = useCallback((status = "todo") => {
    setModal({ task: null, status, key: `create-${Date.now()}` });
  }, []);

  const openEdit = useCallback((task) => {
    setModal({ task, status: task.status, key: `edit-${task.id}` });
  }, []);

  const closeModal = useCallback(() => setModal(null), []);

  const handleSave = async (values) => {
    try {
      if (modal?.task) {
        await updateTask(modal.task.id, values);
        notify("Task updated");
      } else {
        await createTask(values);
        notify("Task created");
      }
      setModal(null);
    } catch (saveError) {
      notify(saveError.message || "Could not save the task.");
      throw saveError;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteTask(deleteTarget.id);
      notify("Task deleted");
      setDeleteTarget(null);
    } catch (deleteError) {
      notify(deleteError.message || "Could not delete the task.");
      throw deleteError;
    }
  };

  const handleMove = async (id, status) => {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.status === status) return;

    try {
      await moveTask(task, status);
      notify(`Moved to ${getStatusMeta(status).label}`);
    } catch (moveError) {
      notify(moveError.message || "Could not move the task.");
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      await toggleTaskComplete(task);
      notify(task.status === "done" ? "Task reopened" : "Task completed");
    } catch (toggleError) {
      notify(toggleError.message || "Could not update the task.");
    }
  };

  const subtitle =
    dueToday > 0
      ? `You have ${dueToday} ${dueToday === 1 ? "task" : "tasks"} due today${
          overdue ? ` and ${overdue} needing attention` : ""
        }.`
      : overdue > 0
        ? `${overdue} ${overdue === 1 ? "task is" : "tasks are"} overdue — a quick review will help.`
        : "Everything is on track. Take a moment to plan what’s next.";

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="app-shell">
        <div
          className={`sidebar-scrim${sidebarOpen ? " is-visible" : ""}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
        <Sidebar
          tasks={tasks}
          user={user}
          isAdmin={isAdmin}
          page={page}
          scope={scope}
          category={category}
          onSelectPage={handleSelectPage}
          onSelectScope={handleSelectScope}
          onSelectCategory={handleSelectCategory}
          onLogout={handleLogout}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="app-main">
          <Topbar
            title={page === "admin" ? "Admin console" : title}
            section={page === "admin" ? "Platform" : "Workspace"}
            user={user}
            search={search}
            onSearchChange={setSearch}
            searchRef={searchRef}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenSidebar={() => setSidebarOpen(true)}
            onCreateTask={openCreate}
            showSearch={page === "tasks"}
            showCreate={page === "tasks"}
          />

          <main className="main-content" id="main-content">
            {page === "admin" ? (
              <AdminDashboard user={user} notify={notify} />
            ) : (
              <>
                <section className="welcome" aria-labelledby="welcome-title">
                  <div className="welcome__copy-wrap">
                    <p className="eyebrow">
                      <span className="eyebrow__dot" />
                      {formattedDate}
                    </p>
                    <h1 id="welcome-title">
                      {greeting}, {firstName}{" "}
                      <span className="welcome__spark">✦</span>
                    </h1>
                    <p className="welcome__subtitle">{subtitle}</p>
                  </div>
                  <button
                    type="button"
                    className="button button--primary welcome__cta"
                    onClick={() => openCreate("todo")}
                  >
                    <Icon name="plus" size={18} strokeWidth={2.2} />
                    Add a task
                  </button>
                </section>

                <StatsGrid tasks={tasks} />

                <section className="tasks-panel" aria-labelledby="tasks-title">
                  <header className="tasks-panel__header">
                    <div>
                      <div className="tasks-panel__title-row">
                        <h2 id="tasks-title">{title}</h2>
                        <span className="count-pill">{visibleTasks.length}</span>
                      </div>
                      <p>
                        {view === "board"
                          ? "Drag a card to update its status, or open it to edit the details."
                          : "A compact view of everything in your current filter."}
                      </p>
                    </div>
                    <div
                      className="view-switch"
                      role="group"
                      aria-label="Task view"
                    >
                      <button
                        type="button"
                        className={view === "board" ? "is-active" : ""}
                        onClick={() => setView("board")}
                        aria-pressed={view === "board"}
                      >
                        <Icon name="grid" size={16} />
                        <span>Board</span>
                      </button>
                      <button
                        type="button"
                        className={view === "list" ? "is-active" : ""}
                        onClick={() => setView("list")}
                        aria-pressed={view === "list"}
                      >
                        <Icon name="list" size={16} />
                        <span>List</span>
                      </button>
                    </div>
                  </header>

                  <div className="tasks-toolbar">
                    <div className="tasks-toolbar__filters">
                      <span className="filter-label">
                        <Icon name="filter" size={15} />
                        Filter
                      </span>

                      <label className="filter-select">
                        <span className="sr-only">Priority</span>
                        <Icon name="flag" size={15} />
                        <select
                          value={priority}
                          onChange={(event) => setPriority(event.target.value)}
                        >
                          <option value="all">All priorities</option>
                          <option value="high">High priority</option>
                          <option value="medium">Medium priority</option>
                          <option value="low">Low priority</option>
                        </select>
                        <Icon name="chevron-down" size={14} />
                      </label>

                      <label className="filter-select">
                        <span className="sr-only">Sort tasks</span>
                        <Icon name="arrow-up-down" size={15} />
                        <select
                          value={sort}
                          onChange={(event) => setSort(event.target.value)}
                        >
                          <option value="due-asc">Due soonest</option>
                          <option value="priority">Highest priority</option>
                          <option value="newest">Newest first</option>
                        </select>
                        <Icon name="chevron-down" size={14} />
                      </label>

                      {hasFilters && (
                        <button
                          type="button"
                          className="clear-filters"
                          onClick={clearFilters}
                        >
                          <Icon name="x" size={13} />
                          Clear
                        </button>
                      )}
                    </div>

                    <span className="tasks-toolbar__count">
                      Showing {visibleTasks.length} of {tasks.length}
                    </span>
                  </div>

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

                  {isLoading ? (
                    <div
                      className="tasks-loading"
                      role="status"
                      aria-live="polite"
                    >
                      <span className="spinner" aria-hidden="true" />
                      Loading tasks from the API…
                    </div>
                  ) : visibleTasks.length === 0 ? (
                    <EmptyState
                      hasFilters={hasFilters}
                      onClearFilters={clearFilters}
                      onCreateTask={openCreate}
                    />
                  ) : view === "board" ? (
                    <TaskBoard
                      tasks={visibleTasks}
                      onEdit={openEdit}
                      onDelete={setDeleteTarget}
                      onToggleComplete={handleToggleComplete}
                      onMove={handleMove}
                      onCreate={openCreate}
                    />
                  ) : (
                    <TaskList
                      tasks={visibleTasks}
                      onEdit={openEdit}
                      onDelete={setDeleteTarget}
                      onToggleComplete={handleToggleComplete}
                    />
                  )}
                </section>

                <footer className="app-footer">
                  <span>TaskFlow</span>
                  <span className="app-footer__dot" />
                  <span>Tasks sync with the TaskFlow API</span>
                </footer>
              </>
            )}
          </main>
        </div>
      </div>

      {modal && (
        <TaskModal
          key={modal.key}
          task={modal.task}
          initialStatus={modal.status}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          task={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
