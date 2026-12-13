import { useState } from "react";
import Icon from "./Icon";
import TaskCard from "./TaskCard";
import { STATUSES } from "../utils/taskUtils";

export default function TaskBoard({
  tasks,
  onEdit,
  onDelete,
  onToggleComplete,
  onMove,
  onCreate,
}) {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  const handleDragStart = (event, task) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", task.id);
    setDraggingId(task.id);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverStatus(null);
  };

  const handleDrop = (event, status) => {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    setDragOverStatus(null);
    setDraggingId(null);
    if (id) onMove(id, status);
  };

  return (
    <div className="board">
      {STATUSES.map((status) => {
        const items = tasks.filter((task) => task.status === status.value);
        const isOver = dragOverStatus === status.value;
        return (
          <section
            key={status.value}
            className={`board-column board-column--${status.value}${
              isOver ? " is-drag-over" : ""
            }`}
            aria-label={`${status.label} tasks`}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDragOverStatus(status.value);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setDragOverStatus(null);
              }
            }}
            onDrop={(event) => handleDrop(event, status.value)}
          >
            <header className="board-column__header">
              <span className={`status-dot status-dot--${status.value}`} />
              <h2>{status.label}</h2>
              <span className="board-column__count">{items.length}</span>
              <button
                type="button"
                className="icon-button icon-button--small board-column__add"
                onClick={() => onCreate(status.value)}
                aria-label={`Add a task to ${status.label}`}
                title={`Add to ${status.label}`}
              >
                <Icon name="plus" size={16} />
              </button>
            </header>

            <div className="board-column__body">
              {items.length > 0 ? (
                items.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isDragging={draggingId === task.id}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onToggleComplete={onToggleComplete}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                  />
                ))
              ) : (
                <div className="board-column__empty">
                  <Icon name="inbox" size={22} />
                  <p>
                    {isOver ? "Drop it here" : "No tasks in this column"}
                  </p>
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
