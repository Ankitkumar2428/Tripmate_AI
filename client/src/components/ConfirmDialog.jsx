import { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

/**
 * Accessible native <dialog> confirmation modal.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const value = dialog.returnValue;
      dialog.returnValue = '';
      if (value === 'confirm') {
        onConfirm?.();
      } else {
        onCancel?.();
      }
    };

    // Light dismiss fallback for browsers without closedby="any"
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close('cancel');
      }
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [onConfirm, onCancel]);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} {...({ closedby: 'any' })}>
      <div className="glass-card rounded-2xl p-6 border border-slate-700/70 shadow-2xl">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              destructive ? 'bg-rose-500/15 text-rose-400' : 'bg-cyan-500/15 text-cyan-300'
            }`}
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h1 id={titleId} className="text-lg font-bold text-white">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{message}</p>
          </div>
        </div>

        <form method="dialog" className="mt-6 flex items-center justify-end gap-3">
          <button
            value="cancel"
            autoFocus={destructive}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 transition"
          >
            {cancelLabel}
          </button>
          <button
            value="confirm"
            autoFocus={!destructive}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/25'
                : 'bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110'
            }`}
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}
