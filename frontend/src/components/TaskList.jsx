import Icon from "./Icon";
import {
  formatDueDate,
  getCategoryMeta,
  getPriorityMeta,
  getStatusMeta,
  isOverdue,
} from "../utils/taskUtils";

export default function TaskList({
  tasks,
  onEdit,
  onDelete,
  onToggleComplete,
}) {
  return (
    <div className="task-list" role="list" aria-label="Task list">
      <div className="task-list__head" aria-hidden="true">
        <span>Task</span>
        <span>Category</span>
        <span>Due date</span>
        <span>Priority</span>
        <span>Status</span>
        <span />
      </div>

      {tasks.map((task) => {
        const category = getCategoryMeta(task.category);
        const priority = getPriorityMeta(task.priority);
        const status = getStatusMeta(task.status);
        const overdue = isOverdue(task);
        const done = task.status === "done";

        return (
          <article
            key={task.id}
            className={`task-row${done ? " is-done" : ""}`}
            role="listitem"
          >
            <div className="task-row__main">
              <button
                type="button"
                className={`row-check${done ? " is-complete" : ""}`}
                onClick={() => onToggleComplete(task)}
                aria-label={
                  done
                    ? `Mark ${task.title} as to do`
                    : `Mark ${task.title} complete`
                }
              >
                {done && <Icon name="check" size={12} strokeWidth={2.8} />}
              </button>
              <div className="task-row__copy">
                <button
                  type="button"
                  className="task-row__title"
                  onClick={() => onEdit(task)}
                >
                  {task.title}
                </button>
                {task.description && (
                  <p className="task-row__description">{task.description}</p>
                )}
              </div>
            </div>

            <span className="task-row__category">
              <span className="category-tag">
                <span
                  className="category-tag__dot"
                  style={{ background: category.color }}
                />
                {task.category}
              </span>
            </span>

            <span
              className={`task-row__due${
                overdue ? " is-overdue" : ""
              }${done ? " is-complete" : ""}`}
            >
              <Icon name="calendar" size={14} />
              {task.dueDate ? formatDueDate(task.dueDate) : "No date"}
            </span>

            <span className="task-row__priority">
              <span className={`priority-badge priority-badge--${task.priority}`}>
                <span />
                {priority.label}
              </span>
            </span>

            <span className={`status-pill status-pill--${task.status}`}>
              <span className={`status-dot status-dot--${task.status}`} />
              {status.label}
            </span>

            <span className="task-row__actions">
              <button
                type="button"
                className="icon-button icon-button--small"
                onClick={() => onEdit(task)}
                aria-label={`Edit ${task.title}`}
                title="Edit task"
              >
                <Icon name="pencil" size={15} />
              </button>
              <button
                type="button"
                className="icon-button icon-button--small icon-button--danger"
                onClick={() => onDelete(task)}
                aria-label={`Delete ${task.title}`}
                title="Delete task"
              >
                <Icon name="trash" size={15} />
              </button>
            </span>
          </article>
        );
      })}
    </div>
  );
}
