import { useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import {
  createCategorySchema,
  formatZodIssues,
  slugifyCategoryName
} from "../shared/validation.js";
import { ApiClientError } from "../lib/api.js";
import { DeleteConfirmModal } from "./DeleteConfirmModal.jsx";
export function CategoriesView({
  categories,
  loading,
  isSignedIn,
  onSignIn,
  onSelectCategory,
  onCreateCategory,
  onDeleteCategory
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const handleCreate = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    const payload = {
      name,
      slug: slug.trim() ? slug.trim() : void 0,
      description
    };
    const parsed = createCategorySchema.safeParse(payload);
    if (!parsed.success) {
      const errs = {};
      for (const issue of formatZodIssues(parsed.error)) {
        errs[issue.field] = issue.message;
      }
      setFieldErrors(errs);
      setFormError("Fix the highlighted fields before creating the category.");
      return;
    }
    if (!isSignedIn) {
      setFormError("Sign in to add new categories.");
      return;
    }
    setSubmitting(true);
    try {
      await onCreateCategory(parsed.data);
      setName("");
      setSlug("");
      setDescription("");
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.issues.length > 0) {
          const errs = {};
          for (const issue of error.issues) errs[issue.field] = issue.message;
          setFieldErrors(errs);
        }
        setFormError(error.message);
      } else {
        setFormError(error instanceof Error ? error.message : "Unable to create category.");
      }
    } finally {
      setSubmitting(false);
    }
  };
  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await onDeleteCategory(pendingDelete.id);
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Unable to delete category.");
    } finally {
      setDeleteBusy(false);
    }
  };
  return <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Relational Categories
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Parent lookup table linked to catalog items via a foreign key with{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">ON DELETE RESTRICT</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <div className="lg:col-span-2 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th scope="col" className="py-3 pl-5 pr-3">Category</th>
                  <th scope="col" className="px-3 py-3">Slug</th>
                  <th scope="col" className="px-3 py-3 text-right">Items</th>
                  <th scope="col" className="px-3 py-3 text-right">Total Units</th>
                  <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i} className="h-[52px]">
                      <td className="pl-5 pr-3"><div className="h-3.5 w-32 animate-pulse rounded bg-slate-200" /></td>
                      <td className="px-3"><div className="h-3.5 w-20 animate-pulse rounded bg-slate-200" /></td>
                      <td className="px-3 text-right"><div className="ml-auto h-3.5 w-8 animate-pulse rounded bg-slate-200" /></td>
                      <td className="px-3 text-right"><div className="ml-auto h-3.5 w-12 animate-pulse rounded bg-slate-200" /></td>
                      <td className="pl-3 pr-5 text-right"><div className="ml-auto h-3.5 w-20 animate-pulse rounded bg-slate-200" /></td>
                    </tr>)}
                {!loading && categories.map((cat) => <tr key={cat.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="py-3 pl-5 pr-3">
                        <div className="font-medium text-slate-900">{cat.name}</div>
                        <div className="text-xs text-slate-500">{cat.description || "No description"}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-600">
                        {cat.slug}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                        {cat.itemCount}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {cat.totalUnits.toLocaleString("en-US")}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
    type="button"
    onClick={() => onSelectCategory(cat.slug)}
    aria-label={`View items in ${cat.name}`}
    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
  >
                            <span>View items</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
    type="button"
    onClick={() => {
      setDeleteError(null);
      setPendingDelete(cat);
    }}
    aria-label={`Delete category "${cat.name}"`}
    disabled={!isSignedIn}
    title={!isSignedIn ? "Sign in to delete categories" : cat.itemCount > 0 ? "Protected by foreign key constraint (contains items)" : "Delete empty category"}
    className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
  >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>)}
              </tbody>
            </table>
          </div>
          {!loading && categories.length === 0 && <div className="px-6 py-12 text-center text-sm text-slate-500">
              No categories found.
            </div>}
        </div>

        {
    /* Create Category Form */
  }
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Add Category</h2>
          <p className="mt-0.5 text-xs text-slate-500">POST /api/categories · Auth required</p>

          <form onSubmit={handleCreate} noValidate className="mt-4 space-y-4">
            {!isSignedIn && <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-900">
                <p>Sign in to create or delete categories.</p>
                <button
    type="button"
    onClick={onSignIn}
    className="mt-2 rounded bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
  >
                  Sign in
                </button>
              </div>}

            {formError && <div
    role="alert"
    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
  >
                {formError}
              </div>}

            <div>
              <label htmlFor="cat-name" className="block text-xs font-medium text-slate-700">
                Name <span className="text-red-600">*</span>
              </label>
              <input
    id="cat-name"
    type="text"
    value={name}
    onChange={(e) => setName(e.target.value)}
    placeholder="Actuators"
    className={`mt-1 w-full rounded-md border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.name ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
  />
              {fieldErrors.name && <p className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="cat-slug" className="block text-xs font-medium text-slate-700">
                Slug <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
    id="cat-slug"
    type="text"
    value={slug}
    onChange={(e) => setSlug(e.target.value)}
    placeholder={name ? slugifyCategoryName(name) : "actuators"}
    className={`mt-1 w-full rounded-md border px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${fieldErrors.slug ? "border-red-400 bg-red-50/40" : "border-slate-200 bg-white"}`}
  />
              {fieldErrors.slug && <p className="mt-1 text-xs text-red-700">{fieldErrors.slug}</p>}
            </div>

            <div>
              <label htmlFor="cat-desc" className="block text-xs font-medium text-slate-700">
                Description
              </label>
              <textarea
    id="cat-desc"
    rows={2}
    value={description}
    onChange={(e) => setDescription(e.target.value)}
    placeholder="Servo motors, linear actuators, and drivers."
    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
  />
            </div>

            <button
    type="submit"
    disabled={submitting}
    className="w-full rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer disabled:opacity-50"
  >
              {submitting ? "Creating\u2026" : "Create Category"}
            </button>
          </form>
        </div>
      </div>

      <DeleteConfirmModal
    open={pendingDelete !== null}
    title={pendingDelete ? `Delete "${pendingDelete.name}"?` : "Delete category?"}
    description={pendingDelete && pendingDelete.itemCount > 0 ? `This category currently has ${pendingDelete.itemCount} linked items. Deleting it will test the PostgreSQL foreign key restriction (HTTP 409 Conflict).` : "This permanently removes the category record from PostgreSQL."}
    busy={deleteBusy}
    error={deleteError}
    onConfirm={handleConfirmDelete}
    onCancel={() => setPendingDelete(null)}
  />
    </div>;
}
