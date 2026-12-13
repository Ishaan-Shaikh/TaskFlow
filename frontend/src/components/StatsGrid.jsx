import Icon from "./Icon";
import { getDateKey, isOverdue } from "../utils/taskUtils";

export default function StatsGrid({ tasks }) {
  const total = tasks.length;
  const done = tasks.filter((task) => task.status === "done").length;
  const inProgress = tasks.filter(
    (task) => task.status === "in-progress",
  ).length;
  const overdue = tasks.filter(isOverdue).length;
  const dueToday = tasks.filter(
    (task) =>
      task.dueDate === getDateKey() && task.status !== "done",
  ).length;
  const progress = total ? Math.round((done / total) * 100) : 0;

  const cards = [
    {
      label: "Total tasks",
      value: total,
      detail: `${total - done} active across your workspace`,
      icon: "inbox",
      tone: "violet",
    },
    {
      label: "In progress",
      value: inProgress,
      detail: `${dueToday} ${dueToday === 1 ? "task" : "tasks"} due today`,
      icon: "play",
      tone: "blue",
    },
    {
      label: "Completed",
      value: done,
      detail: `${progress}% of all tasks complete`,
      icon: "check-circle",
      tone: "green",
      progress,
    },
    {
      label: "Overdue",
      value: overdue,
      detail: overdue ? "Give these a little attention" : "You’re all caught up",
      icon: "alert-triangle",
      tone: "rose",
    },
  ];

  return (
    <section className="stats-grid" aria-label="Task summary">
      {cards.map((card) => (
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
  );
}
