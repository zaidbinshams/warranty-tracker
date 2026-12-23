import {
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import type { ReactNode } from "react";

type Props = {
  eyebrow: string;
  title: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
};

/*
 * The shared frame of every dialog.
 *
 * It uses the browser's own <dialog>. Opening
 * it with showModal() keeps the focus inside,
 * and close() returns the focus to the button
 * that opened it.
 */
function Modal({
  eyebrow,
  title,
  className = "",
  onClose,
  children,
}: Props) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const titleId = useId();

  /*
   * A layout effect cleans up before React
   * removes the dialog from the page. A normal
   * effect would be too late to return focus.
   */
  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal-backdrop"
      aria-labelledby={titleId}
      onCancel={(event) => {
        /*
         * Escape sends "cancel". Closing a file
         * picker does too, but from the file
         * input, and must not close the dialog.
         */
        if (
          event.target !== event.currentTarget
        ) {
          return;
        }

        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div className={`modal ${className}`}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">
              {eyebrow}
            </p>

            <h3 id={titleId}>{title}</h3>
          </div>

          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {children}
      </div>
    </dialog>
  );
}

export default Modal;
