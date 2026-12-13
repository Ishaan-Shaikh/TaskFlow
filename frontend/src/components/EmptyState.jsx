import Icon from "./Icon";

export default function EmptyState({ hasFilters, onClearFilters, onCreateTask }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">
        <Icon name={hasFilters ? "search" : "sparkles"} size={28} />
      </span>
      <h2>{hasFilters ? "No tasks match these filters" : "A clean slate"}</h2>
      <p>
        {hasFilters
          ? "Try a different search, scope, or priority — or clear the filters to see everything."
          : "Create your first task and turn a plan into progress."}
      </p>
      <div className="empty-state__actions">
        {hasFilters ? (
          <button
            type="button"
            className="button button--ghost"
            onClick={onClearFilters}
          >
            <Icon name="refresh" size={16} />
            Clear filters
          </button>
        ) : (
          <button
            type="button"
            className="button button--primary"
            onClick={() => onCreateTask("todo")}
          >
            <Icon name="plus" size={17} />
            Create a task
          </button>
        )}
      </div>
    </div>
  );
}
