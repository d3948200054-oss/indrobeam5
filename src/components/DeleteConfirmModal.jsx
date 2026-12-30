import { useEffect, useRef } from "react";
import { X } from "lucide-react";
export function DeleteConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Delete",
  busy = false,
  error = null,
  onConfirm,
  onCancel
}) {
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const handleKey = (event) => {
      if (event.key === "Escape" && !busy) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, busy, onCancel]);
  if (!open) return null;
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="delete-dialog-title"
    onClick={() => {
      if (!busy) onCancel();
    }}
  >
      <div
    className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg"
    onClick={(e) => e.stopPropagation()}
  >
        <div className="flex items-start justify-between gap-4">
          <h2 id="delete-dialog-title" className="text-base font-semibold text-slate-900">
            {title}
          </h2>
          <button
    type="button"
    onClick={onCancel}
    disabled={busy}
    aria-label="Close confirmation dialog"
    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
  >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>

        {error && <div
    role="alert"
    className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
  >
            {error}
          </div>}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
    ref={cancelRef}
    type="button"
    onClick={onCancel}
    disabled={busy}
    className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
  >
            Cancel
          </button>
          <button
    type="button"
    onClick={onConfirm}
    disabled={busy}
    className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
  >
            {busy ? "Deleting\u2026" : confirmLabel}
          </button>
        </div>
      </div>
    </div>;
}
