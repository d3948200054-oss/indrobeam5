import { describe, it, expect } from 'vitest';
import {
  registrationSchema,
  loginSchema,
  createItemSchema,
  patchItemSchema,
  listItemsQuerySchema,
  createCategorySchema,
  idParamSchema,
  parseDollarsToCents,
  parseTagsInput,
  slugifyCategoryName,
} from './validation.js';

// Note: registrationSchema and loginSchema don't exist in this project's validation.js
// (that's indrobeam2's auth schemas). The catalog validation covers items/categories.

describe('idParamSchema', () => {
  it('coerces a string integer to number', () => {
    expect(idParamSchema.safeParse({ id: '5' }).data).toEqual({ id: 5 });
  });

  it('rejects non-positive integers', () => {
    expect(idParamSchema.safeParse({ id: '0' }).success).toBe(false);
    expect(idParamSchema.safeParse({ id: '-1' }).success).toBe(false);
  });

  it('rejects non-numeric strings', () => {
    expect(idParamSchema.safeParse({ id: 'abc' }).success).toBe(false);
  });
});

describe('createItemSchema', () => {
  const valid = {
    sku: 'SNS-001',
    name: 'Test Sensor',
    categoryId: 1,
    priceCents: 4950,
    quantity: 10,
    status: 'active',
    tags: ['sensor', 'iot'],
  };

  it('accepts a valid item payload', () => {
    const result = createItemSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.data?.sku).toBe('SNS-001');
  });

  it('uppercases the SKU', () => {
    const result = createItemSchema.safeParse({ ...valid, sku: 'sns-001' });
    expect(result.data?.sku).toBe('SNS-001');
  });

  it('lowercases and deduplicates tags', () => {
    const result = createItemSchema.safeParse({ ...valid, tags: ['Sensor', 'SENSOR', 'iot'] });
    expect(result.data?.tags).toEqual(['sensor', 'iot']);
  });

  it('defaults missing optional fields', () => {
    const minimal = { sku: 'MIN-01', name: 'Minimal', categoryId: 1, priceCents: 100 };
    const result = createItemSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    expect(result.data?.status).toBe('active');
    expect(result.data?.quantity).toBe(0);
    expect(result.data?.tags).toEqual([]);
  });

  it('rejects SKU shorter than 2 characters', () => {
    expect(createItemSchema.safeParse({ ...valid, sku: 'A' }).success).toBe(false);
  });

  it('rejects negative price', () => {
    expect(createItemSchema.safeParse({ ...valid, priceCents: -1 }).success).toBe(false);
  });

  it('rejects invalid status enum', () => {
    expect(createItemSchema.safeParse({ ...valid, status: 'unknown' }).success).toBe(false);
  });

  it('rejects more than 8 tags', () => {
    const manyTags = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
    expect(createItemSchema.safeParse({ ...valid, tags: manyTags }).success).toBe(false);
  });
});

describe('patchItemSchema', () => {
  it('accepts a partial payload', () => {
    expect(patchItemSchema.safeParse({ quantity: 5 }).success).toBe(true);
  });

  it('rejects an empty payload', () => {
    expect(patchItemSchema.safeParse({}).success).toBe(false);
  });
});

describe('listItemsQuerySchema', () => {
  it('applies defaults for all optional fields', () => {
    const result = listItemsQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    expect(result.data?.page).toBe(1);
    expect(result.data?.limit).toBe(10);
    expect(result.data?.sortBy).toBe('createdAt');
    expect(result.data?.sortOrder).toBe('desc');
  });

  it('rejects page < 1', () => {
    expect(listItemsQuerySchema.safeParse({ page: '0' }).success).toBe(false);
  });

  it('rejects limit > 100', () => {
    expect(listItemsQuerySchema.safeParse({ limit: '101' }).success).toBe(false);
  });

  it('coerces string numbers', () => {
    const result = listItemsQuerySchema.safeParse({ page: '3', limit: '20' });
    expect(result.data?.page).toBe(3);
    expect(result.data?.limit).toBe(20);
  });
});

describe('createCategorySchema', () => {
  it('accepts a valid category', () => {
    const result = createCategorySchema.safeParse({ name: 'Sensors', description: 'All sensor types' });
    expect(result.success).toBe(true);
  });

  it('rejects a name shorter than 2 characters', () => {
    expect(createCategorySchema.safeParse({ name: 'S' }).success).toBe(false);
  });

  it('rejects an invalid slug', () => {
    expect(createCategorySchema.safeParse({ name: 'Sensors', slug: 'NO SPACES' }).success).toBe(false);
  });
});

describe('parseDollarsToCents', () => {
  it('converts "49.95" to 4995', () => {
    expect(parseDollarsToCents('49.95')).toBe(4995);
  });

  it('converts "$100.00" to 10000', () => {
    expect(parseDollarsToCents('$100.00')).toBe(10000);
  });

  it('returns null for empty string', () => {
    expect(parseDollarsToCents('')).toBe(null);
  });

  it('returns null for non-numeric input', () => {
    expect(parseDollarsToCents('abc')).toBe(null);
  });

  it('rounds to nearest cent', () => {
    expect(parseDollarsToCents('1.999')).toBe(null); // 3 decimal places invalid
    expect(parseDollarsToCents('1.99')).toBe(199);
  });
});

describe('parseTagsInput', () => {
  it('splits comma-separated tags and lowercases', () => {
    expect(parseTagsInput('Sensor, IoT, MEMS')).toEqual(['sensor', 'iot', 'mems']);
  });

  it('deduplicates tags', () => {
    expect(parseTagsInput('a, A, a')).toEqual(['a']);
  });

  it('filters empty segments', () => {
    expect(parseTagsInput('a,,b,')).toEqual(['a', 'b']);
  });
});

describe('slugifyCategoryName', () => {
  it('converts spaces and mixed case to slug', () => {
    expect(slugifyCategoryName('Power Modules')).toBe('power-modules');
  });

  it('strips leading/trailing hyphens', () => {
    expect(slugifyCategoryName(' --test-- ')).toBe('test');
  });

  it('truncates to 80 characters', () => {
    const long = 'a'.repeat(100);
    expect(slugifyCategoryName(long)).toHaveLength(80);
  });
});
