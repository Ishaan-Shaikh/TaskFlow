import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";

export default function ConfirmDialog({
  task,
  title = "Delete this task?",
  description,
  confirmLabel = "Delete task",
  busyLabel = "Deleting…",
  cancelLabel = "Keep task",
  onClose,
  onConfirm,
}) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => cancelRef.current?.focus(), 60);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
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

  const message =
    description ??
    `“${task?.title}” will be permanently removed from your workspace. This action can’t be undone.`;

  return createPortal(
    <div
      className="modal-backdrop modal-backdrop--center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
      >
        <span className="confirm-dialog__icon">
          <Icon name="trash" size={22} />
        </span>
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-description">{message}</p>
        <div className="confirm-dialog__actions">
          <button
            ref={cancelRef}
            type="button"
            className="button button--ghost"
            onClick={onClose}
            disabled={isDeleting}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="button button--danger"
            disabled={isDeleting}
            onClick={async () => {
              if (isDeleting) return;
              setIsDeleting(true);
              try {
                await onConfirm();
              } catch {
                // The parent reports the failure and keeps the dialog open.
              } finally {
                setIsDeleting(false);
              }
            }}
          >
            <Icon name="trash" size={16} />
            {isDeleting ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
