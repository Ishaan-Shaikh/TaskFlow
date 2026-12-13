import Icon from "./Icon";

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="toast__icon">
        <Icon name="check-circle" size={18} />
      </span>
      <span className="toast__message">{toast.message}</span>
      <button
        type="button"
        className="icon-button icon-button--small toast__close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}
