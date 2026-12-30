import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { formatCurrencyCents } from "../shared/pagination.js";
const STATUS_STYLE = {
  active: { label: "Active", className: "text-emerald-700" },
  draft: { label: "Draft", className: "text-amber-700" },
  archived: { label: "Archived", className: "text-slate-500" }
};
const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "name:asc", label: "Name A\u2013Z" },
  { value: "priceCents:asc", label: "Price low\u2013high" },
  { value: "priceCents:desc", label: "Price high\u2013low" },
  { value: "quantity:asc", label: "Stock low\u2013high" },
  { value: "quantity:desc", label: "Stock high\u2013low" }
];
export function ItemsView({
  items,
  categories,
  pagination,
  summary,
  loading,
  error,
  search,
  categoryFilter,
  statusFilter,
  ownerFilter,
  sortBy,
  sortOrder,
  limit,
  isSignedIn,
  onSearchChange,
  onCategoryChange,
  onStatusChange,
  onOwnerChange,
  onSortChange,
  onLimitChange,
  onPageChange,
  onClearFilters,
  onRetry,
  onCreateClick,
  onViewItem,
  onEditItem,
  onDeleteItem
}) {
  const hasActiveFilters = search.trim().length > 0 || categoryFilter !== "all" || statusFilter !== "all" || ownerFilter !== "all";
  const startRow = pagination.total === 0 ? 0 : pagination.offset + 1;
  const endRow = Math.min(pagination.total, pagination.offset + items.length);
  return <div className="space-y-6">
      {
    /* Header row */
  }
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Catalog Resources
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Paginated product inventory backed by PostgreSQL with Zod-validated CRUD endpoints.
          </p>
        </div>
        <button
    type="button"
    onClick={onCreateClick}
    className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 whitespace-nowrap shrink-0 cursor-pointer"
  >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Item</span>
        </button>
      </div>

      {
    /* Flat hairline summary strip */
  }
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-4">
        <div className="bg-white px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Matching Items</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {summary.totalItems}
          </div>
        </div>
        <div className="bg-white px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Active Records</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {summary.activeCount}
          </div>
        </div>
        <div className="bg-white px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Units in Stock</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {summary.totalUnits.toLocaleString("en-US")}
          </div>
        </div>
        <div className="bg-white px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Inventory Value</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatCurrencyCents(summary.inventoryValueCents)}
          </div>
        </div>
      </div>

      {
    /* Single-elevation table surface with integrated toolbar & pagination */
  }
      <div className="rounded-lg border border-slate-200 bg-white">
        {
    /* Toolbar */
  }
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <label htmlFor="catalog-search" className="sr-only">
                Search items by name, SKU, or description
              </label>
              <Search
    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
    aria-hidden="true"
  />
              <input
    id="catalog-search"
    type="search"
    value={search}
    onChange={(e) => onSearchChange(e.target.value)}
    placeholder="Search name, SKU, or description…"
    className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
  />
              {search && <button
    type="button"
    onClick={() => onSearchChange("")}
    aria-label="Clear search query"
    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
  >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>}
            </div>

            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1" role="group" aria-label="Filter by status">
              {["all", "active", "draft", "archived"].map((status) => <button
    key={status}
    type="button"
    onClick={() => onStatusChange(status)}
    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${statusFilter === status ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
  >
                  {status === "all" ? "All" : status.charAt(0).toUpperCase() + status.slice(1)}
                </button>)}
            </div>

            {isSignedIn && <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1" role="group" aria-label="Filter by ownership">
                <button
    type="button"
    onClick={() => onOwnerChange("all")}
    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${ownerFilter === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
  >
                  All items
                </button>
                <button
    type="button"
    onClick={() => onOwnerChange("mine")}
    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${ownerFilter === "mine" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
  >
                  Mine
                </button>
              </div>}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            <label htmlFor="category-filter" className="sr-only">
              Filter by category
            </label>
            <select
    id="category-filter"
    value={categoryFilter}
    onChange={(e) => onCategoryChange(e.target.value)}
    className="w-full sm:w-auto rounded-md border border-slate-200 bg-white px-2 sm:px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
  >
              <option value="all">All categories</option>
              {categories.map((cat) => <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>)}
            </select>

            <label htmlFor="sort-filter" className="sr-only">
              Sort items
            </label>
            <select
    id="sort-filter"
    value={`${sortBy}:${sortOrder}`}
    onChange={(e) => {
      const [nextField, nextOrder] = e.target.value.split(":");
      onSortChange(nextField, nextOrder);
    }}
    className="w-full sm:w-auto rounded-md border border-slate-200 bg-white px-2 sm:px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
  >
              {SORT_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>)}
            </select>

            <label htmlFor="limit-select" className="sr-only">
              Rows per page
            </label>
            <select
    id="limit-select"
    value={String(limit)}
    onChange={(e) => onLimitChange(Number(e.target.value))}
    className="w-full sm:w-auto rounded-md border border-slate-200 bg-white px-2 sm:px-3 py-2 text-xs font-medium text-slate-700 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
  >
              <option value="5">5 / page</option>
              <option value="10">10 / page</option>
              <option value="20">20 / page</option>
            </select>
          </div>
        </div>

        {
    /* Error banner */
  }
        {error && <div
    role="alert"
    className="flex flex-wrap items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800"
  >
            <span>{error}</span>
            <button
    type="button"
    onClick={onRetry}
    className="rounded-md border border-red-200 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0 cursor-pointer"
  >
              Retry
            </button>
          </div>}

        {
    /* Desktop Table */
  }
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th scope="col" className="py-3 pl-5 pr-3">SKU</th>
                <th scope="col" className="px-3 py-3">Item</th>
                <th scope="col" className="px-3 py-3">Category</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-3 py-3 text-right">Price</th>
                <th scope="col" className="px-3 py-3 text-right">Stock</th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && Array.from({ length: Math.min(limit, 5) }).map((_, index) => <tr key={index} className="h-[52px]">
                    <td className="pl-5 pr-3"><div className="h-3.5 w-20 animate-pulse rounded bg-slate-200" /></td>
                    <td className="px-3"><div className="h-3.5 w-52 animate-pulse rounded bg-slate-200" /></td>
                    <td className="px-3"><div className="h-3.5 w-20 animate-pulse rounded bg-slate-200" /></td>
                    <td className="px-3"><div className="h-3.5 w-14 animate-pulse rounded bg-slate-200" /></td>
                    <td className="px-3 text-right"><div className="ml-auto h-3.5 w-16 animate-pulse rounded bg-slate-200" /></td>
                    <td className="px-3 text-right"><div className="ml-auto h-3.5 w-10 animate-pulse rounded bg-slate-200" /></td>
                    <td className="pl-3 pr-5 text-right"><div className="ml-auto h-3.5 w-20 animate-pulse rounded bg-slate-200" /></td>
                  </tr>)}

              {!loading && items.map((item) => {
    const statusMeta = STATUS_STYLE[item.status];
    return <tr
      key={item.id}
      className="group h-[52px] transition-colors hover:bg-slate-50/80"
    >
                      <td className="whitespace-nowrap py-2.5 pl-5 pr-3 font-mono text-xs text-slate-600 tabular-nums">
                        {item.sku}
                      </td>
                      <td className="max-w-xs px-3 py-2.5">
                        <button
      type="button"
      onClick={() => onViewItem(item)}
      className="block truncate text-left font-medium text-slate-900 hover:text-blue-700 focus-visible:outline-none focus-visible:underline cursor-pointer"
    >
                          {item.name}
                        </button>
                        <div className="truncate text-xs text-slate-500">
                          {item.description || "No description"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-700">
                        {item.categoryName}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs font-medium">
                        <span className={statusMeta.className}>{statusMeta.label}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                        {formatCurrencyCents(item.priceCents)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 pr-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
      type="button"
      onClick={() => onViewItem(item)}
      aria-label={`Inspect "${item.name}"`}
      className="rounded p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
    >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
      type="button"
      onClick={() => onEditItem(item)}
      aria-label={`Edit "${item.name}"`}
      disabled={!item.isOwner}
      title={item.isOwner ? "Edit item" : item.isSeeded ? "Read-only sample item" : "Only creator can edit"}
      className="rounded p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
    >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
      type="button"
      onClick={() => onDeleteItem(item)}
      aria-label={`Delete "${item.name}"`}
      disabled={!item.isOwner}
      title={item.isOwner ? "Delete item" : item.isSeeded ? "Read-only sample item" : "Only creator can delete"}
      className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
    >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>;
  })}
            </tbody>
          </table>
        </div>

        {
    /* Mobile Stacked Rows */
  }
        <div className="divide-y divide-slate-100 md:hidden">
          {loading && Array.from({ length: 4 }).map((_, index) => <div key={index} className="space-y-2 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
              </div>)}
          {!loading && items.map((item) => {
    const statusMeta = STATUS_STYLE[item.status];
    return <div key={item.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
      type="button"
      onClick={() => onViewItem(item)}
      className="truncate text-left text-sm font-medium text-slate-900 hover:text-blue-700 cursor-pointer"
    >
                        {item.name}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-mono">{item.sku}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.categoryName}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${statusMeta.className}`}>
                          {statusMeta.label}
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-mono text-sm font-medium tabular-nums text-slate-900 shrink-0">
                      {formatCurrencyCents(item.priceCents)}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500 tabular-nums">
                      Stock: <strong className="font-mono text-slate-800">{item.quantity}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
      type="button"
      onClick={() => onViewItem(item)}
      className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
    >
                        Inspect
                      </button>
                      {item.isOwner && <>
                          <button
      type="button"
      onClick={() => onEditItem(item)}
      className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
    >
                            Edit
                          </button>
                          <button
      type="button"
      onClick={() => onDeleteItem(item)}
      className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
    >
                            Delete
                          </button>
                        </>}
                    </div>
                  </div>
                </div>;
  })}
        </div>

        {
    /* Empty State */
  }
        {!loading && !error && items.length === 0 && <div className="px-6 py-14 text-center">
            <h2 className="text-sm font-semibold text-slate-900">
              {hasActiveFilters ? "No items match your filters" : "No catalog items yet"}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {hasActiveFilters ? "Try adjusting your search query, category, or status filter." : "Create the first item to populate the PostgreSQL inventory table."}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {hasActiveFilters && <button
    type="button"
    onClick={onClearFilters}
    className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
  >
                  Clear Filters
                </button>}
              <button
    type="button"
    onClick={onCreateClick}
    className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
  >
                New Item
              </button>
            </div>
          </div>}

        {
    /* Pagination Footer */
  }
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 text-xs text-slate-600">
          <div className="tabular-nums">
            {pagination.total === 0 ? <span>Showing 0 items</span> : <span>
                Showing <strong className="font-medium text-slate-900">{startRow}–{endRow}</strong>{" "}
                of <strong className="font-medium text-slate-900">{pagination.total}</strong> items
                <span className="mx-1.5 text-slate-300">·</span>
                Page {pagination.page} of {pagination.totalPages}
              </span>}
          </div>
          <div className="flex items-center gap-2">
            <button
    type="button"
    onClick={() => onPageChange(pagination.page - 1)}
    disabled={!pagination.hasPrevPage || loading}
    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
  >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
    type="button"
    onClick={() => onPageChange(pagination.page + 1)}
    disabled={!pagination.hasNextPage || loading}
    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
  >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>;
}
