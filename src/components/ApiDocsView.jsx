import { useState } from "react";
import { Play } from "lucide-react";
import { buildItemsQueryString } from "../shared/pagination.js";
import { ITEM_SORT_FIELDS, ITEM_STATUSES, SORT_ORDERS } from "../shared/validation.js";
import { CopyButton } from "./CopyButton.jsx";
const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/items",
    auth: "Public",
    summary: "List items with pagination, full-text search, category/status filters, and sorting.",
    params: "page, limit (1\u2013100), search, category, status, owner (all|mine), sortBy, sortOrder",
    responseCode: "200 OK"
  },
  {
    method: "GET",
    path: "/api/items/:id",
    auth: "Public",
    summary: "Retrieve a single catalog item joined with its parent category.",
    params: "id (positive integer)",
    responseCode: "200 OK \xB7 404"
  },
  {
    method: "POST",
    path: "/api/items",
    auth: "Bearer Token",
    summary: "Validate payload with Zod and insert a new item owned by the signed-in user.",
    params: "sku, name, description, categoryId, priceCents, quantity, status, tags[]",
    responseCode: "201 Created \xB7 409"
  },
  {
    method: "PUT",
    path: "/api/items/:id",
    auth: "Bearer Token",
    summary: "Replace all fields on an item you own using full Zod schema validation.",
    params: "id + full item payload",
    responseCode: "200 OK \xB7 403"
  },
  {
    method: "PATCH",
    path: "/api/items/:id",
    auth: "Bearer Token",
    summary: "Partially update one or more fields on an item you own.",
    params: "id + at least one item field",
    responseCode: "200 OK \xB7 403"
  },
  {
    method: "DELETE",
    path: "/api/items/:id",
    auth: "Bearer Token",
    summary: "Delete an item owned by the signed-in user.",
    params: "id (positive integer)",
    responseCode: "204 No Content"
  },
  {
    method: "GET",
    path: "/api/categories",
    auth: "Public",
    summary: "List all categories with SQL-aggregated itemCount and totalUnits.",
    params: "none",
    responseCode: "200 OK"
  },
  {
    method: "POST",
    path: "/api/categories",
    auth: "Bearer Token",
    summary: "Create a unique relational category with auto-generated slug fallback.",
    params: "name, slug (optional), description",
    responseCode: "201 Created \xB7 409"
  },
  {
    method: "DELETE",
    path: "/api/categories/:id",
    auth: "Bearer Token",
    summary: "Delete an empty category (foreign key blocks deleting categories with items).",
    params: "id (positive integer)",
    responseCode: "204 \xB7 409 Conflict"
  },
  {
    method: "GET",
    path: "/api/me",
    auth: "Bearer Token",
    summary: "Upsert and return the authenticated user profile and owned item count.",
    params: "none",
    responseCode: "200 OK \xB7 401"
  }
];
const METHOD_COLOR = {
  GET: "text-emerald-700",
  POST: "text-blue-700",
  PUT: "text-amber-700",
  PATCH: "text-amber-700",
  DELETE: "text-red-700"
};
const VALIDATION_ERROR_EXAMPLE = `{
  "error": "VALIDATION_ERROR",
  "message": "Invalid query parameters.",
  "issues": [
    {
      "field": "limit",
      "message": "Limit cannot exceed 100",
      "code": "too_big"
    }
  ]
}`;
export function ApiDocsView({ categories }) {
  const [endpointMode, setEndpointMode] = useState("items");
  const [page, setPage] = useState("1");
  const [limit, setLimit] = useState("3");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState("priceCents");
  const [sortOrder, setSortOrder] = useState("desc");
  const [running, setRunning] = useState(false);
  const [responseStatus, setResponseStatus] = useState(null);
  const [responseUrl, setResponseUrl] = useState("");
  const [responseBody, setResponseBody] = useState("");
  const previewUrl = endpointMode === "categories" ? "/api/categories" : endpointMode === "invalid" ? "/api/items?page=0&limit=500" : `/api/items${buildItemsQueryString({
    page: Number(page) || 1,
    limit: Number(limit) || 3,
    search,
    category,
    status,
    sortBy,
    sortOrder
  })}`;
  const handleRun = async (event) => {
    event.preventDefault();
    setRunning(true);
    setResponseUrl(previewUrl);
    try {
      const res = await fetch(previewUrl);
      setResponseStatus(res.status);
      const json = await res.json();
      setResponseBody(JSON.stringify(json, null, 2));
    } catch (error) {
      setResponseStatus(null);
      setResponseBody(
        JSON.stringify(
          { error: error instanceof Error ? error.message : "Request failed" },
          null,
          2
        )
      );
    } finally {
      setRunning(false);
    }
  };
  return <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          API Documentation
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete REST endpoint contract, Zod validation schema rules, and a live read-only
          request runner.
        </p>
      </div>

      {
    /* Live GET Request Runner */
  }
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Interactive Request Runner</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Execute live read queries or trigger a real HTTP 400 Zod validation response.
          </p>
        </div>

        <form onSubmit={handleRun} className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1 w-fit" role="group" aria-label="Choose request preset">
            <button
    type="button"
    onClick={() => setEndpointMode("items")}
    className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${endpointMode === "items" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
  >
              GET /api/items
            </button>
            <button
    type="button"
    onClick={() => setEndpointMode("categories")}
    className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${endpointMode === "categories" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
  >
              GET /api/categories
            </button>
            <button
    type="button"
    onClick={() => setEndpointMode("invalid")}
    className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${endpointMode === "invalid" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
  >
              Test Zod 400 Error
            </button>
          </div>

          {endpointMode === "items" && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
              <div>
                <label htmlFor="doc-page" className="block text-xs font-medium text-slate-600">
                  page
                </label>
                <input
    id="doc-page"
    type="number"
    value={page}
    onChange={(e) => setPage(e.target.value)}
    className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
  />
              </div>
              <div>
                <label htmlFor="doc-limit" className="block text-xs font-medium text-slate-600">
                  limit
                </label>
                <input
    id="doc-limit"
    type="number"
    value={limit}
    onChange={(e) => setLimit(e.target.value)}
    className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
  />
              </div>
              <div className="col-span-2 sm:col-span-1 lg:col-span-1">
                <label htmlFor="doc-search" className="block text-xs font-medium text-slate-600">
                  search
                </label>
                <input
    id="doc-search"
    type="text"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder="sensor"
    className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
  />
              </div>
              <div>
                <label htmlFor="doc-category" className="block text-xs font-medium text-slate-600">
                  category
                </label>
                <select
    id="doc-category"
    value={category}
    onChange={(e) => setCategory(e.target.value)}
    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
  >
                  <option value="all">all</option>
                  {categories.map((cat) => <option key={cat.id} value={cat.slug}>
                      {cat.slug}
                    </option>)}
                </select>
              </div>
              <div>
                <label htmlFor="doc-status" className="block text-xs font-medium text-slate-600">
                  status
                </label>
                <select
    id="doc-status"
    value={status}
    onChange={(e) => setStatus(e.target.value)}
    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
  >
                  <option value="all">all</option>
                  {ITEM_STATUSES.map((value) => <option key={value} value={value}>
                      {value}
                    </option>)}
                </select>
              </div>
              <div>
                <label htmlFor="doc-sortby" className="block text-xs font-medium text-slate-600">
                  sortBy
                </label>
                <select
    id="doc-sortby"
    value={sortBy}
    onChange={(e) => setSortBy(e.target.value)}
    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
  >
                  {ITEM_SORT_FIELDS.map((field) => <option key={field} value={field}>
                      {field}
                    </option>)}
                </select>
              </div>
              <div>
                <label htmlFor="doc-sortorder" className="block text-xs font-medium text-slate-600">
                  sortOrder
                </label>
                <select
    id="doc-sortorder"
    value={sortOrder}
    onChange={(e) => setSortOrder(e.target.value)}
    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
  >
                  {SORT_ORDERS.map((order) => <option key={order} value={order}>
                      {order}
                    </option>)}
                </select>
              </div>
            </div>}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
              <span className="mr-2 font-semibold text-emerald-700">GET</span>
              <span>{previewUrl}</span>
            </div>
            <button
    type="submit"
    disabled={running}
    className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
  >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{running ? "Sending\u2026" : "Send Request"}</span>
            </button>
          </div>

          {responseBody && <div className="space-y-2 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
    className={`font-mono font-semibold ${responseStatus !== null && responseStatus < 300 ? "text-emerald-700" : "text-red-700"}`}
  >
                    HTTP {responseStatus ?? "Error"}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono text-slate-500">{responseUrl}</span>
                </div>
                <CopyButton value={responseBody} label="Copy JSON" />
              </div>
              <pre className="max-h-96 overflow-auto rounded-md border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
                {responseBody}
              </pre>
            </div>}
        </form>
      </section>

      {
    /* Endpoint Reference Table */
  }
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Endpoint Reference</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            All write endpoints validate requests with Zod and require a verified Bearer token.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th scope="col" className="py-3 pl-5 pr-3">Method</th>
                <th scope="col" className="px-3 py-3">Path</th>
                <th scope="col" className="px-3 py-3">Access</th>
                <th scope="col" className="px-3 py-3">Summary</th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ENDPOINTS.map((ep) => <tr key={`${ep.method}-${ep.path}`} className="align-top">
                  <td className="whitespace-nowrap py-3 pl-5 pr-3 font-mono text-xs font-semibold">
                    <span className={METHOD_COLOR[ep.method]}>{ep.method}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-900">
                    {ep.path}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">
                    {ep.auth}
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-xs font-medium text-slate-800">{ep.summary}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">{ep.params}</div>
                  </td>
                  <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right font-mono text-xs text-slate-600">
                    {ep.responseCode}
                  </td>
                </tr>)}
            </tbody>
          </table>
        </div>
      </section>

      {
    /* Zod Error Format */
  }
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Zod Validation Error Format</h2>
          <p className="mt-1 text-xs text-slate-600">
            Invalid query parameters, non-integer IDs, or malformed payloads return HTTP 400 with
            field-level issues.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800">
            {VALIDATION_ERROR_EXAMPLE}
          </pre>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Standard Status Codes</h2>
          <dl className="mt-3 divide-y divide-slate-100 text-xs">
            <div className="flex items-start justify-between gap-4 py-2">
              <dt className="font-mono font-semibold text-emerald-700 shrink-0">200 / 201 / 204</dt>
              <dd className="text-right text-slate-600">Success, created, or deleted with empty body.</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2">
              <dt className="font-mono font-semibold text-amber-700 shrink-0">400 Bad Request</dt>
              <dd className="text-right text-slate-600">Zod validation error or invalid JSON syntax.</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2">
              <dt className="font-mono font-semibold text-red-700 shrink-0">401 Unauthorized</dt>
              <dd className="text-right text-slate-600">Missing, invalid, or expired Bearer ID token.</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2">
              <dt className="font-mono font-semibold text-red-700 shrink-0">403 Forbidden</dt>
              <dd className="text-right text-slate-600">Item is a read-only sample or owned by another user.</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2">
              <dt className="font-mono font-semibold text-slate-700 shrink-0">404 Not Found</dt>
              <dd className="text-right text-slate-600">Requested record ID does not exist.</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2">
              <dt className="font-mono font-semibold text-amber-700 shrink-0">409 Conflict</dt>
              <dd className="text-right text-slate-600">Unique SKU/slug collision or FK restrict violation.</dd>
            </div>
          </dl>
        </div>
      </section>
    </div>;
}
