import { useEffect } from "react";
import { X } from "lucide-react";
import { buildCurlSnippet, formatCurrencyCents } from "../shared/pagination.js";
import { CopyButton } from "./CopyButton.jsx";
const STATUS_DISPLAY = {
  active: { label: "Active", className: "text-emerald-700" },
  draft: { label: "Draft", className: "text-amber-700" },
  archived: { label: "Archived", className: "text-slate-500" }
};
export function ItemDetailModal({ item, onClose, onEdit, onDelete }) {
  useEffect(() => {
    if (!item) return;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [item, onClose]);
  if (!item) return null;
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const getCurl = buildCurlSnippet({
    baseUrl,
    method: "GET",
    path: `/api/items/${item.id}`
  });
  const patchCurl = buildCurlSnippet({
    baseUrl,
    method: "PATCH",
    path: `/api/items/${item.id}`,
    requiresAuth: true,
    body: { quantity: item.quantity + 10 }
  });
  const formattedDate = (iso) => new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
  const statusMeta = STATUS_DISPLAY[item.status];
  const jsonPreview = JSON.stringify(item, null, 2);
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
    role="dialog"
    aria-modal="true"
    aria-labelledby="item-detail-title"
    onClick={onClose}
  >
      <div
    className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white shadow-lg"
    onClick={(e) => e.stopPropagation()}
  >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">{item.sku}</span>
              <span aria-hidden="true">·</span>
              <span>{item.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${statusMeta.className}`}>{statusMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">ID #{item.id}</span>
            </div>
            <h2
    id="item-detail-title"
    className="mt-1 truncate text-lg font-semibold text-slate-900"
  >
              {item.name}
            </h2>
          </div>
          <button
    type="button"
    onClick={onClose}
    aria-label="Close item details"
    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
  >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-6 overflow-y-auto px-6 py-5">
          <p className="text-sm leading-relaxed text-slate-600">
            {item.description || "No description provided for this item."}
          </p>

          <dl className="grid grid-cols-2 gap-4 border-y border-slate-200 py-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">Unit Price</dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                {formatCurrencyCents(item.priceCents)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Stock Quantity</dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                {item.quantity}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Stock Value</dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                {formatCurrencyCents(item.priceCents * item.quantity)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Updated</dt>
              <dd className="mt-1 text-sm text-slate-900 tabular-nums">
                {formattedDate(item.updatedAt)}
              </dd>
            </div>
          </dl>

          {item.tags.length > 0 && <div className="text-xs text-slate-500">
              <span className="font-medium text-slate-700">Tags: </span>
              {item.tags.join(" \xB7 ")}
            </div>}

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-700">JSON Response Payload</h3>
              <CopyButton value={jsonPreview} label="Copy JSON" />
            </div>
            <pre className="overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800">
              {jsonPreview}
            </pre>
          </div>

          <div className="space-y-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-700">Fetch Item (curl)</h3>
                <CopyButton value={getCurl} label="Copy curl" />
              </div>
              <pre className="overflow-x-auto rounded-md border border-slate-200 bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100">
                {getCurl}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-700">Partial Update (curl)</h3>
                <CopyButton value={patchCurl} label="Copy curl" />
              </div>
              <pre className="overflow-x-auto rounded-md border border-slate-200 bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100">
                {patchCurl}
              </pre>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
          <p className="text-xs text-slate-500">
            {item.isSeeded ? "Read-only sample record. Create your own item to edit or delete." : item.isOwner ? "Owned by your account. You may edit or delete this record." : "Read-only record owned by another user."}
          </p>
          <div className="flex items-center gap-2">
            {item.isOwner && <>
                <button
    type="button"
    onClick={() => {
      onClose();
      onEdit(item);
    }}
    className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
  >
                  Edit
                </button>
                <button
    type="button"
    onClick={() => {
      onClose();
      onDelete(item);
    }}
    className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0 cursor-pointer"
  >
                  Delete
                </button>
              </>}
            <button
    type="button"
    onClick={onClose}
    className="rounded-md bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
  >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>;
}
