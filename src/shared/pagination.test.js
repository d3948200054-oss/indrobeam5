import { describe, it, expect } from 'vitest';
import {
  computePagination,
  formatCurrencyCents,
  escapeLikePattern,
  buildItemsQueryString,
} from './pagination.js';

describe('computePagination', () => {
  it('returns correct pagination for page 1', () => {
    const p = computePagination(50, 1, 10);
    expect(p.page).toBe(1);
    expect(p.limit).toBe(10);
    expect(p.total).toBe(50);
    expect(p.totalPages).toBe(5);
    expect(p.offset).toBe(0);
    expect(p.hasNextPage).toBe(true);
    expect(p.hasPrevPage).toBe(false);
  });

  it('returns correct pagination for a middle page', () => {
    const p = computePagination(50, 3, 10);
    expect(p.page).toBe(3);
    expect(p.offset).toBe(20);
    expect(p.hasNextPage).toBe(true);
    expect(p.hasPrevPage).toBe(true);
  });

  it('returns correct pagination for the last page', () => {
    const p = computePagination(50, 5, 10);
    expect(p.hasNextPage).toBe(false);
    expect(p.hasPrevPage).toBe(true);
  });

  it('handles zero total items', () => {
    const p = computePagination(0, 1, 10);
    expect(p.total).toBe(0);
    expect(p.totalPages).toBe(1);
    expect(p.hasNextPage).toBe(false);
    expect(p.hasPrevPage).toBe(false);
  });

  it('clamps page to minimum 1', () => {
    const p = computePagination(10, 0, 10);
    expect(p.page).toBe(1);
  });

  it('clamps limit to max 100', () => {
    const p = computePagination(1000, 1, 999);
    expect(p.limit).toBe(100);
  });

  it('handles partial last page', () => {
    const p = computePagination(23, 3, 10);
    expect(p.totalPages).toBe(3);
    expect(p.hasNextPage).toBe(false);
  });
});

describe('formatCurrencyCents', () => {
  it('formats 4950 as $49.50', () => {
    expect(formatCurrencyCents(4950)).toBe('$49.50');
  });

  it('formats 100 as $1.00', () => {
    expect(formatCurrencyCents(100)).toBe('$1.00');
  });

  it('formats 0 as $0.00', () => {
    expect(formatCurrencyCents(0)).toBe('$0.00');
  });

  it('handles NaN gracefully', () => {
    expect(formatCurrencyCents(NaN)).toBe('$0.00');
  });
});

describe('escapeLikePattern', () => {
  it('escapes percent signs', () => {
    expect(escapeLikePattern('50%')).toBe('50\\%');
  });

  it('escapes underscores', () => {
    expect(escapeLikePattern('a_b')).toBe('a\\_b');
  });

  it('escapes backslashes', () => {
    expect(escapeLikePattern('a\\b')).toBe('a\\\\b');
  });

  it('leaves normal text unchanged', () => {
    expect(escapeLikePattern('sensor')).toBe('sensor');
  });
});

describe('buildItemsQueryString', () => {
  it('builds an empty string when no params', () => {
    expect(buildItemsQueryString({})).toBe('');
  });

  it('includes page and limit', () => {
    const qs = buildItemsQueryString({ page: 2, limit: 20 });
    expect(qs).toContain('page=2');
    expect(qs).toContain('limit=20');
  });

  it('omits "all" owner filter', () => {
    const qs = buildItemsQueryString({ owner: 'all' });
    expect(qs).not.toContain('owner');
  });

  it('includes "mine" owner filter', () => {
    const qs = buildItemsQueryString({ owner: 'mine' });
    expect(qs).toContain('owner=mine');
  });

  it('omits empty search', () => {
    const qs = buildItemsQueryString({ search: '   ' });
    expect(qs).not.toContain('search');
  });

  it('includes non-empty search', () => {
    const qs = buildItemsQueryString({ search: 'sensor' });
    expect(qs).toContain('search=sensor');
  });
});
