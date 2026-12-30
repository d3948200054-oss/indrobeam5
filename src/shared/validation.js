import { z } from 'zod';

export const ITEM_STATUSES = /** @type {const} */ (['active', 'draft', 'archived']);

export const ITEM_SORT_FIELDS = /** @type {const} */ ([
  'createdAt',
  'updatedAt',
  'name',
  'priceCents',
  'quantity',
  'sku',
]);

export const SORT_ORDERS = /** @type {const} */ (['asc', 'desc']);

export const idParamSchema = z.object({
  id: z.coerce
    .number()
    .int({ message: 'ID must be an integer' })
    .positive({ message: 'ID must be a positive integer' }),
});

const skuSchema = z
  .string()
  .trim()
  .min(2, 'SKU must be at least 2 characters')
  .max(40, 'SKU must be at most 40 characters')
  .regex(/^[A-Za-z0-9-]+$/, 'SKU may only contain letters, numbers, and hyphens')
  .transform((value) => value.toUpperCase());

const tagsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, 'Tag cannot be empty')
      .max(24, 'Each tag must be at most 24 characters'),
  )
  .max(8, 'At most 8 tags are allowed')
  .transform((values) => Array.from(new Set(values.map((tag) => tag.toLowerCase()))));

const baseItemFields = {
  sku: skuSchema,
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(140, 'Name must be at most 140 characters'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be at most 1000 characters'),
  categoryId: z.coerce
    .number()
    .int('Category must be a valid integer ID')
    .positive('Please select a category'),
  priceCents: z.coerce
    .number()
    .int('Price in cents must be a whole integer')
    .min(0, 'Price cannot be negative')
    .max(100_000_000, 'Price exceeds maximum allowed value'),
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole integer')
    .min(0, 'Quantity cannot be negative')
    .max(1_000_000, 'Quantity exceeds maximum allowed value'),
  status: z.enum(ITEM_STATUSES),
  tags: tagsSchema,
};

export const createItemSchema = z.object({
  ...baseItemFields,
  description: baseItemFields.description.default(''),
  quantity: baseItemFields.quantity.default(0),
  status: baseItemFields.status.default('active'),
  tags: baseItemFields.tags.default([]),
});

export const updateItemSchema = createItemSchema;

export const patchItemSchema = z
  .object(baseItemFields)
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export const listItemsQuerySchema = z.object({
  page: z.coerce
    .number()
    .int('Page must be an integer')
    .min(1, 'Page must be at least 1')
    .default(1),
  limit: z.coerce
    .number()
    .int('Limit must be an integer')
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .default(10),
  search: z
    .string()
    .trim()
    .max(120, 'Search query must be at most 120 characters')
    .optional(),
  category: z
    .string()
    .trim()
    .max(80, 'Category filter must be at most 80 characters')
    .optional(),
  status: z.enum(ITEM_STATUSES).optional(),
  owner: z.enum(['all', 'mine']).default('all'),
  sortBy: z.enum(ITEM_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(SORT_ORDERS).default('desc'),
});

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(80, 'Category name must be at most 80 characters'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug must be at least 2 characters')
    .max(80, 'Slug must be at most 80 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase letters, numbers, and hyphens')
    .optional(),
  description: z
    .string()
    .trim()
    .max(400, 'Description must be at most 400 characters')
    .default(''),
});

/** @param {import('zod').ZodError} error */
export function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : '_root',
    message: issue.message,
    code: issue.code,
  }));
}

export function slugifyCategoryName(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function parseTagsInput(raw) {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((part) => part.trim().toLowerCase())
        .filter((part) => part.length > 0),
    ),
  );
}

export function parseDollarsToCents(raw) {
  const cleaned = raw.trim().replace(/[$,]/g, '');
  if (!cleaned) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}
