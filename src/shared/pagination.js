/**
 * @typedef {Object} PaginationMeta
 * @property {number} page
 * @property {number} limit
 * @property {number} total
 * @property {number} totalPages
 * @property {boolean} hasNextPage
 * @property {boolean} hasPrevPage
 * @property {number} offset
 */

export function computePagination(total, page, limit) {
  const safeTotal = Math.max(0, Math.floor(total));
  const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  const safePage = Math.max(1, Math.floor(page));
  const totalPages = safeTotal === 0 ? 1 : Math.ceil(safeTotal / safeLimit);
  const offset = (safePage - 1) * safeLimit;

  return {
    page: safePage,
    limit: safeLimit,
    total: safeTotal,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1 && safeTotal > 0,
    offset,
  };
}

export function formatCurrencyCents(cents) {
  const value = (Number.isFinite(cents) ? cents : 0) / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function escapeLikePattern(raw) {
  return raw.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function buildItemsQueryString(params) {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.limit !== undefined) qs.set('limit', String(params.limit));
  if (params.search && params.search.trim()) qs.set('search', params.search.trim());
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (params.owner && params.owner !== 'all') qs.set('owner', params.owner);
  if (params.sortBy) qs.set('sortBy', params.sortBy);
  if (params.sortOrder) qs.set('sortOrder', params.sortOrder);
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

export function buildCurlSnippet(options) {
  const cleanBase = options.baseUrl.replace(/\/+$/, '');
  const lines = [`curl -X ${options.method} "${cleanBase}${options.path}"`];
  if (options.requiresAuth) {
    lines.push('  -H "Authorization: Bearer $TOKEN"');
  }
  if (options.body) {
    lines.push('  -H "Content-Type: application/json"');
    lines.push(`  -d '${JSON.stringify(options.body, null, 2)}'`);
  }
  return lines.join(' \\\n');
}

export function buildPostmanCollection(baseUrl) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    info: {
      name: 'CatalogAPI — PostgreSQL REST CRUD',
      description:
        'Complete CRUD API collection with Zod validation, pagination, search filtering, and relational categories.',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    variable: [
      { key: 'baseUrl', value: cleanBase },
      { key: 'idToken', value: '<JWT_TOKEN>' },
      { key: 'itemId', value: '1' },
    ],
    item: [
      {
        name: 'Auth — Get Token',
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json' }],
          body: {
            mode: 'raw',
            raw: JSON.stringify({ uid: 'user123', email: 'user@example.com', displayName: 'Test User' }, null, 2),
          },
          url: {
            raw: '{{baseUrl}}/api/auth/login',
            host: ['{{baseUrl}}'],
            path: ['api', 'auth', 'login'],
          },
        },
      },
      {
        name: 'Items — List (Paginated & Filtered)',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/items?page=1&limit=10&search=sensor&status=active&sortBy=priceCents&sortOrder=desc',
            host: ['{{baseUrl}}'],
            path: ['api', 'items'],
            query: [
              { key: 'page', value: '1' },
              { key: 'limit', value: '10' },
              { key: 'search', value: 'sensor' },
              { key: 'status', value: 'active' },
              { key: 'sortBy', value: 'priceCents' },
              { key: 'sortOrder', value: 'desc' },
            ],
          },
        },
      },
      {
        name: 'Items — Get by ID',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/items/{{itemId}}',
            host: ['{{baseUrl}}'],
            path: ['api', 'items', '{{itemId}}'],
          },
        },
      },
      {
        name: 'Items — Create (Auth)',
        request: {
          method: 'POST',
          header: [
            { key: 'Authorization', value: 'Bearer {{idToken}}' },
            { key: 'Content-Type', value: 'application/json' },
          ],
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                sku: 'SNS-4090',
                name: 'Barometric Pressure Sensor',
                description: 'High-precision MEMS pressure transducer with I2C interface.',
                categoryId: 1,
                priceCents: 4950,
                quantity: 35,
                status: 'active',
                tags: ['mems', 'i2c', 'industrial'],
              },
              null,
              2,
            ),
          },
          url: {
            raw: '{{baseUrl}}/api/items',
            host: ['{{baseUrl}}'],
            path: ['api', 'items'],
          },
        },
      },
      {
        name: 'Items — Partial Update (PATCH, Auth)',
        request: {
          method: 'PATCH',
          header: [
            { key: 'Authorization', value: 'Bearer {{idToken}}' },
            { key: 'Content-Type', value: 'application/json' },
          ],
          body: {
            mode: 'raw',
            raw: JSON.stringify({ quantity: 50, priceCents: 4499 }, null, 2),
          },
          url: {
            raw: '{{baseUrl}}/api/items/{{itemId}}',
            host: ['{{baseUrl}}'],
            path: ['api', 'items', '{{itemId}}'],
          },
        },
      },
      {
        name: 'Items — Full Replace (PUT, Auth)',
        request: {
          method: 'PUT',
          header: [
            { key: 'Authorization', value: 'Bearer {{idToken}}' },
            { key: 'Content-Type', value: 'application/json' },
          ],
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                sku: 'SNS-4090',
                name: 'Barometric Pressure Sensor Rev B',
                description: 'Updated calibration curve with wider temperature range.',
                categoryId: 1,
                priceCents: 5200,
                quantity: 28,
                status: 'active',
                tags: ['mems', 'calibrated'],
              },
              null,
              2,
            ),
          },
          url: {
            raw: '{{baseUrl}}/api/items/{{itemId}}',
            host: ['{{baseUrl}}'],
            path: ['api', 'items', '{{itemId}}'],
          },
        },
      },
      {
        name: 'Items — Delete (Auth)',
        request: {
          method: 'DELETE',
          header: [{ key: 'Authorization', value: 'Bearer {{idToken}}' }],
          url: {
            raw: '{{baseUrl}}/api/items/{{itemId}}',
            host: ['{{baseUrl}}'],
            path: ['api', 'items', '{{itemId}}'],
          },
        },
      },
      {
        name: 'Categories — List with Item Counts',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/categories',
            host: ['{{baseUrl}}'],
            path: ['api', 'categories'],
          },
        },
      },
      {
        name: 'Categories — Create (Auth)',
        request: {
          method: 'POST',
          header: [
            { key: 'Authorization', value: 'Bearer {{idToken}}' },
            { key: 'Content-Type', value: 'application/json' },
          ],
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                name: 'Power Modules',
                description: 'DC-DC converters, regulators, and battery controllers.',
              },
              null,
              2,
            ),
          },
          url: {
            raw: '{{baseUrl}}/api/categories',
            host: ['{{baseUrl}}'],
            path: ['api', 'categories'],
          },
        },
      },
      {
        name: 'Items — Trigger Zod Validation Error (400)',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/items?page=0&limit=500',
            host: ['{{baseUrl}}'],
            path: ['api', 'items'],
            query: [
              { key: 'page', value: '0' },
              { key: 'limit', value: '500' },
            ],
          },
        },
      },
    ],
  };
}
