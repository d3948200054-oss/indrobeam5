import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  ITEM_STATUSES,
  createItemSchema,
  formatZodIssues,
  parseDollarsToCents,
  parseTagsInput
} from "../shared/validation.js";
import { ApiClientError } from "../lib/api.js";
const STATUS_LABELS = {
  active: "Active",
  draft: "Draft",
  archived: "Archived"
};
export function ItemFormModal({
  open,
  mode,
  initialItem,
  categories,
  isSignedIn,
  onSignIn,
  onClose,
  onSubmitCreate,
  onSubmitEdit
}) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priceDollars, setPriceDollars] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [status, setStatus] = useState("active");
  const [tagsRaw, setTagsRaw] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialItem) {
      setSku(initialItem.sku);
      setName(initialItem.name);
      setDescription(initialItem.description);
      setCategoryId(String(initialItem.categoryId));
      setPriceDollars((initialItem.priceCents / 100).toFixed(2));
      setQuantity(String(initialItem.quantity));
      setStatus(initialItem.status);
      setTagsRaw(initialItem.tags.join(", "));
    } else {
      setSku("");
      setName("");
      setDescription("");
      setCategoryId(categories[0] ? String(categories[0].id) : "");
      setPriceDollars("");
      setQuantity("0");
      setStatus("active");
      setTagsRaw("");
    }
    setFieldErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open, mode, initialItem, categories]);
  useEffect(() => {
    if (!open) return;
    const handleKey = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, submitting, onClose]);
  if (!open) return null;
  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    const parsedCents = parseDollarsToCents(priceDollars);
    const localErrors = {};
    if (parsedCents === null) {
      localErrors.priceCents = "Enter a valid price in USD (e.g. 49.95)";
    }
    const rawPayload = {
      sku,
      name,
      description,
      categoryId: Number(categoryId),
      priceCents: parsedCents ?? -1,
      quantity: Number(quantity),
      status,
      tags: parseTagsInput(tagsRaw)
    };
    const parsed = createItemSchema.safeParse(rawPayload);
    if (!parsed.success) {
      for (const issue of formatZodIssues(parsed.error)) {
        if (!localErrors[issue.field]) {
          localErrors[issue.field] = issue.message;
        }
      }
    }
    if (Object.keys(localErrors).length > 0 || !parsed.success) {
      setFieldErrors(localErrors);
      setFormError("Fix the highlighted fields before saving.");
      return;
    }
    if (!isSignedIn) {
      setFormError("Sign in to save changes to the catalog.");
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "edit" && initialItem) {
        await onSubmitEdit(initialItem.id, parsed.data);
      } else {
        await onSubmitCreate(parsed.data);
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.issues.length > 0) {
          const nextErrors = {};
          for (const issue of error.issues) {
            nextErrors[issue.field] = issue.message;
          }
          setFieldErrors(nextErrors);
        }
        setFormError(error.message);
      } else {
        setFormError(error instanceof Error ? error.message : "Unable to save item.");
      }
    } finally {
      setSubmitting(false);
    }
  };
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
    role="dialog"
    aria-modal="true"
    aria-labelledby="item-form-title"
    onClick={() => {
      if (!submitting) onClose();
    }}
  >
      <div
    className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-lg"
    onClick={(e) => e.stopPropagation()}
  >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="item-form-title" className="text-base font-semibold text-slate-900">
              {mode === "edit" ? "Edit Item" : "Create New Item"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {mode === "edit" ? `PATCH /api/items/${initialItem?.id ?? ""}` : "POST /api/items \xB7 Validated with Zod"}
            </p>
          </div>
          <button
    type="button"
    onClick={onClose}
    disabled={submitting}
    aria-label="Close item form"
    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
  >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
          {!isSignedIn && <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
              <span>Sign in to save items to your catalog. You can preview validation below.</span>
              <button
    type="button"
    onClick={onSignIn}
    className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
  >
                Sign in
              </button>
            </div>}

          {formError && <div
    role="alert"
    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
  >
              {formError}
            </div>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="item-sku" className="block text-xs font-medium text-slate-700">
                SKU <span className="text-red-600">*</span>
              </label>
              <input
    id="item-sku"
    type="text"
    value={sku}
    onChange={(e) => setSku(e.target.value)}
    placeholder="SNS-4090"
    className={`mt-1 w-full rounded-md border px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.sku ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
    aria-invalid={Boolean(fieldErrors.sku)}
  />
              {fieldErrors.sku && <p className="mt-1 text-xs text-red-700">{fieldErrors.sku}</p>}
            </div>

            <div>
              <label htmlFor="item-category" className="block text-xs font-medium text-slate-700">
                Category <span className="text-red-600">*</span>
              </label>
              <select
    id="item-category"
    value={categoryId}
    onChange={(e) => setCategoryId(e.target.value)}
    className={`mt-1 w-full rounded-md border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.categoryId ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
    aria-invalid={Boolean(fieldErrors.categoryId)}
  >
                <option value="">Select category…</option>
                {categories.map((cat) => <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>)}
              </select>
              {fieldErrors.categoryId && <p className="mt-1 text-xs text-red-700">{fieldErrors.categoryId}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="item-name" className="block text-xs font-medium text-slate-700">
              Item Name <span className="text-red-600">*</span>
            </label>
            <input
    id="item-name"
    type="text"
    value={name}
    onChange={(e) => setName(e.target.value)}
    placeholder="Barometric Pressure Sensor"
    className={`mt-1 w-full rounded-md border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.name ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
    aria-invalid={Boolean(fieldErrors.name)}
  />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="item-description" className="block text-xs font-medium text-slate-700">
              Description
            </label>
            <textarea
    id="item-description"
    rows={3}
    value={description}
    onChange={(e) => setDescription(e.target.value)}
    placeholder="Concise technical summary of specifications and interface."
    className={`mt-1 w-full rounded-md border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.description ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
    aria-invalid={Boolean(fieldErrors.description)}
  />
            {fieldErrors.description && <p className="mt-1 text-xs text-red-700">{fieldErrors.description}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="item-price" className="block text-xs font-medium text-slate-700">
                Unit Price (USD) <span className="text-red-600">*</span>
              </label>
              <input
    id="item-price"
    type="text"
    inputMode="decimal"
    value={priceDollars}
    onChange={(e) => setPriceDollars(e.target.value)}
    placeholder="49.50"
    className={`mt-1 w-full rounded-md border px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.priceCents ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
    aria-invalid={Boolean(fieldErrors.priceCents)}
  />
              {fieldErrors.priceCents && <p className="mt-1 text-xs text-red-700">{fieldErrors.priceCents}</p>}
            </div>

            <div>
              <label htmlFor="item-quantity" className="block text-xs font-medium text-slate-700">
                Stock Quantity <span className="text-red-600">*</span>
              </label>
              <input
    id="item-quantity"
    type="number"
    min={0}
    step={1}
    value={quantity}
    onChange={(e) => setQuantity(e.target.value)}
    className={`mt-1 w-full rounded-md border px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.quantity ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
    aria-invalid={Boolean(fieldErrors.quantity)}
  />
              {fieldErrors.quantity && <p className="mt-1 text-xs text-red-700">{fieldErrors.quantity}</p>}
            </div>

            <div>
              <label htmlFor="item-status" className="block text-xs font-medium text-slate-700">
                Status
              </label>
              <select
    id="item-status"
    value={status}
    onChange={(e) => setStatus(e.target.value)}
    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
  >
                {ITEM_STATUSES.map((value) => <option key={value} value={value}>
                    {STATUS_LABELS[value]}
                  </option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="item-tags" className="block text-xs font-medium text-slate-700">
              Tags <span className="font-normal text-slate-400">(comma-separated, up to 8)</span>
            </label>
            <input
    id="item-tags"
    type="text"
    value={tagsRaw}
    onChange={(e) => setTagsRaw(e.target.value)}
    placeholder="mems, i2c, industrial"
    className={`mt-1 w-full rounded-md border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.tags ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
    aria-invalid={Boolean(fieldErrors.tags)}
  />
            {fieldErrors.tags && <p className="mt-1 text-xs text-red-700">{fieldErrors.tags}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
    type="button"
    onClick={onClose}
    disabled={submitting}
    className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 cursor-pointer"
  >
              Cancel
            </button>
            <button
    type="submit"
    disabled={submitting}
    className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
  >
              {submitting ? "Saving\u2026" : mode === "edit" ? "Save Changes" : "Create Item"}
            </button>
          </div>
        </form>
      </div>
    </div>;
}
