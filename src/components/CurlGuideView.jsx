import { Download } from "lucide-react";
import { buildCurlSnippet, buildPostmanCollection } from "../shared/pagination.js";
import { CopyButton } from "./CopyButton.jsx";
export function CurlGuideView() {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const snippets = [
    {
      title: "01. List paginated items with search & sort",
      description: "Filters by keyword, active status, sorts by price descending, 5 rows per page.",
      command: buildCurlSnippet({
        baseUrl,
        method: "GET",
        path: "/api/items?page=1&limit=5&search=sensor&status=active&sortBy=priceCents&sortOrder=desc"
      })
    },
    {
      title: "02. Get a single item by ID",
      description: "Returns joined category fields along with item attributes.",
      command: buildCurlSnippet({
        baseUrl,
        method: "GET",
        path: "/api/items/1"
      })
    },
    {
      title: "03. Create a new item (POST)",
      description: "Requires a valid session token in $TOKEN.",
      command: buildCurlSnippet({
        baseUrl,
        method: "POST",
        path: "/api/items",
        requiresAuth: true,
        body: {
          sku: "SNS-4090",
          name: "Barometric Pressure Sensor",
          description: "High-precision MEMS pressure transducer with I2C interface.",
          categoryId: 1,
          priceCents: 4950,
          quantity: 35,
          status: "active",
          tags: ["mems", "i2c", "industrial"]
        }
      })
    },
    {
      title: "04. Partially update stock & price (PATCH)",
      description: "Updates only the fields supplied in the JSON body.",
      command: buildCurlSnippet({
        baseUrl,
        method: "PATCH",
        path: "/api/items/17",
        requiresAuth: true,
        body: {
          quantity: 50,
          priceCents: 4499
        }
      })
    },
    {
      title: "05. Delete an item (DELETE)",
      description: "Removes a record owned by the authenticated user and returns HTTP 204.",
      command: buildCurlSnippet({
        baseUrl,
        method: "DELETE",
        path: "/api/items/17",
        requiresAuth: true
      })
    },
    {
      title: "06. List relational categories with counts",
      description: "Aggregates linked item counts and total unit sums via SQL LEFT JOIN.",
      command: buildCurlSnippet({
        baseUrl,
        method: "GET",
        path: "/api/categories"
      })
    },
    {
      title: "07. Verify Zod validation failure (HTTP 400)",
      description: "Demonstrates strict bounds checking on page and limit query parameters.",
      command: buildCurlSnippet({
        baseUrl,
        method: "GET",
        path: "/api/items?page=0&limit=500"
      })
    }
  ];
  const handleDownloadPostman = () => {
    const collection = buildPostmanCollection(baseUrl);
    const blob = new Blob([JSON.stringify(collection, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "catalog-api.postman_collection.json";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };
  return <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            curl &amp; Postman Collection
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Copy-paste commands preconfigured for{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{baseUrl}</code> or
            export a Postman v2.1 collection.
          </p>
        </div>
        <button
    type="button"
    onClick={handleDownloadPostman}
    className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 whitespace-nowrap shrink-0 cursor-pointer"
  >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Download Postman JSON</span>
        </button>
      </div>

      <div className="space-y-4">
        {snippets.map((snippet) => <article key={snippet.title} className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">{snippet.title}</h2>
                <p className="mt-0.5 text-xs text-slate-500">{snippet.description}</p>
              </div>
              <CopyButton value={snippet.command} label="Copy command" />
            </div>
            <pre className="mt-3 overflow-x-auto rounded-md border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {snippet.command}
            </pre>
          </article>)}
      </div>
    </div>;
}
