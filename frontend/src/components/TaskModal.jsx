import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  getDateOffset,
} from "../utils/taskUtils";

export default function TaskModal({
  task,
  initialStatus = "todo",
  onClose,
  onSave,
}) {
  const isEditing = Boolean(task);
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || initialStatus,
    priority: task?.priority || "medium",
    category: task?.category || "Design",
    dueDate: task?.dueDate || getDateOffset(1),
  });
  const [titleError, setTitleError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const dialogRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => titleRef.current?.focus(), 60);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href]',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = bodyOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [onClose]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === "title" && value.trim()) setTitleError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSaving) return;

    if (!form.title.trim()) {
      setTitleError("Give your task a title.");
      titleRef.current?.focus();
      return;
    }

    setIsSaving(true);

    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      });
    } catch {
      // The parent shows the API error and keeps this dialog open.
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <header className="modal__header">
          <div>
            <span className="modal__eyebrow">
              {isEditing ? "Task details" : "New task"}
            </span>
            <h2 id="task-modal-title">
              {isEditing ? "Edit task" : "Create a task"}
            </h2>
            <p>
              {isEditing
                ? "Keep the details up to date so nothing slips."
                : "A clear next step is a good place to start."}
            </p>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <Icon name="x" />
          </button>
        </header>

        <form className="task-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="task-title">Task title</label>
            <input
              ref={titleRef}
              id="task-title"
              name="title"
              type="text"
              value={form.title}
              maxLength={120}
              placeholder="e.g. Prepare the sprint demo"
              onChange={(event) => updateField("title", event.target.value)}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? "task-title-error" : undefined}
            />
            {titleError && (
              <p className="form-error" id="task-title-error" role="alert">
                {titleError}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="task-description">
              Description <span className="optional">Optional</span>
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={3}
              maxLength={1000}
              value={form.description}
              placeholder="Add context, links, or a definition of done…"
              onChange={(event) =>
                updateField("description", event.target.value)
              }
            />
          </div>

          <fieldset className="form-field form-field--fieldset">
            <legend>Status</legend>
            <div className="segmented">
              {STATUSES.map((status) => (
                <button
                  key={status.value}
                  type="button"
                  className={`segmented__option${
                    form.status === status.value ? " is-active" : ""
                  }`}
                  onClick={() => updateField("status", status.value)}
                  aria-pressed={form.status === status.value}
                >
                  <span
                    className={`status-dot status-dot--${status.value}`}
                  />
                  {status.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="form-field form-field--fieldset">
            <legend>Priority</legend>
            <div className="priority-options">
              {PRIORITIES.map((priority) => (
                <button
                  key={priority.value}
                  type="button"
                  className={`priority-option priority-option--${priority.value}${
                    form.priority === priority.value ? " is-active" : ""
                  }`}
                  onClick={() => updateField("priority", priority.value)}
                  aria-pressed={form.priority === priority.value}
                >
                  <span className="priority-option__dot" />
                  {priority.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="task-category">Category</label>
              <div className="select-wrap">
                <select
                  id="task-category"
                  name="category"
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.name} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <Icon name="chevron-down" size={16} />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="task-due-date">Due date</label>
              <input
                id="task-due-date"
                name="dueDate"
                type="date"
                value={form.dueDate}
                onChange={(event) =>
                  updateField("dueDate", event.target.value)
                }
              />
            </div>
          </div>

          <footer className="modal__footer">
            <button
              type="button"
              className="button button--ghost"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="button button--primary"
              disabled={isSaving}
            >
              <Icon
                name={isEditing ? "check" : "plus"}
                size={17}
                strokeWidth={2.2}
              />
              {isSaving
                ? "Saving…"
                : isEditing
                  ? "Save changes"
                  : "Create task"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
