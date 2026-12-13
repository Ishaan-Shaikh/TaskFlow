import Icon from "./Icon";
import {
  formatDueDate,
  getCategoryMeta,
  getInitials,
  getPriorityMeta,
  isOverdue,
} from "../utils/taskUtils";

export default function TaskCard({
  task,
  isDragging,
  onEdit,
  onDelete,
  onToggleComplete,
  onDragStart,
  onDragEnd,
}) {
  const category = getCategoryMeta(task.category);
  const priority = getPriorityMeta(task.priority);
  const overdue = isOverdue(task);
  const done = task.status === "done";

  return (
    <article
      className={`task-card${done ? " is-done" : ""}${
        isDragging ? " is-dragging" : ""
      }`}
      draggable
      onDragStart={(event) => onDragStart(event, task)}
      onDragEnd={onDragEnd}
    >
      <div className="task-card__top">
        <span className={`priority-badge priority-badge--${task.priority}`}>
          <span />
          {priority.label}
        </span>
        <div className="task-card__actions">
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
        </div>
      </div>

      <button
        type="button"
        className="task-card__title"
        onClick={() => onEdit(task)}
      >
        {task.title}
      </button>

      {task.description && (
        <p className="task-card__description">{task.description}</p>
      )}

      <div className="task-card__meta">
        <span className="category-tag">
          <span
            className="category-tag__dot"
            style={{ background: category.color }}
          />
          {task.category}
        </span>
        {task.dueDate && (
          <span
            className={`due-date${overdue ? " is-overdue" : ""}${
              done ? " is-complete" : ""
            }`}
            title={overdue ? "This task is overdue" : undefined}
          >
            <Icon name="calendar" size={14} />
            {formatDueDate(task.dueDate)}
          </span>
        )}
      </div>

      <div className="task-card__footer">
        <button
          type="button"
          className={`complete-button${done ? " is-complete" : ""}`}
          onClick={() => onToggleComplete(task)}
        >
          <span className="complete-button__box">
            {done && <Icon name="check" size={12} strokeWidth={2.6} />}
          </span>
          {done ? "Completed" : "Mark complete"}
          <span className="sr-only">
            {done ? `: reopen ${task.title}` : `: ${task.title}`}
          </span>
        </button>
        <span className="avatar avatar--xs" title="Alex Morgan">
          {getInitials("Alex Morgan")}
        </span>
      </div>
    </article>
  );
}
