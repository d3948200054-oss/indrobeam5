import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './index.js';
import { categories, items, users } from './schema.js';
import { computePagination, escapeLikePattern } from '../shared/pagination.js';
import { slugifyCategoryName } from '../shared/validation.js';

function getPgErrorCode(error) {
  if (!error || typeof error !== 'object') return undefined;
  if (typeof error.code === 'string') return error.code;
  if (error.cause && typeof error.cause === 'object' && typeof error.cause.code === 'string') {
    return error.cause.code;
  }
  return undefined;
}

export class RepositoryError extends Error {
  /** @param {string} message @param {number} statusCode @param {string} code @param {unknown} [cause] */
  constructor(message, statusCode, code, cause) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = 'RepositoryError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function wrapDbError(error, fallbackMessage) {
  if (error instanceof RepositoryError) throw error;
  console.error('Database operation failed:', error);
  const pgCode = getPgErrorCode(error);
  if (pgCode === '23505') {
    throw new RepositoryError('A record with that unique value already exists.', 409, 'UNIQUE_VIOLATION', error);
  }
  if (pgCode === '23503') {
    throw new RepositoryError('Operation blocked by a relational foreign key constraint.', 409, 'FOREIGN_KEY_VIOLATION', error);
  }
  if (pgCode === '22P02') {
    throw new RepositoryError('Invalid parameter syntax.', 400, 'INVALID_INPUT', error);
  }
  throw new RepositoryError(fallbackMessage, 500, 'DATABASE_ERROR', error);
}

export async function getOrCreateUser(uid, email, displayName) {
  try {
    const [row] = await db
      .insert(users)
      .values({ uid, email, displayName: displayName ?? null })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName: displayName ?? null },
      })
      .returning();
    return row;
  } catch (error) {
    wrapDbError(error, 'Database query failed. Please try again later.');
  }
}

export async function findUserByUid(uid) {
  try {
    const [row] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return row ?? null;
  } catch (error) {
    wrapDbError(error, 'Database query failed. Please try again later.');
  }
}

export async function countItemsOwnedByUser(userId) {
  try {
    const [result] = await db
      .select({ count: sql`count(*)::int` })
      .from(items)
      .where(eq(items.ownerId, userId));
    return result?.count ?? 0;
  } catch (error) {
    wrapDbError(error, 'Database query failed. Please try again later.');
  }
}

function mapItemRow(row, viewerUserId) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    categorySlug: row.categorySlug,
    priceCents: row.priceCents,
    quantity: row.quantity,
    status: row.status,
    tags: row.tags ?? [],
    isOwner: viewerUserId !== null && row.ownerId === viewerUserId,
    isSeeded: row.ownerId === null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildSortExpression(sortBy, sortOrder) {
  const dir = sortOrder === 'asc' ? asc : desc;
  switch (sortBy) {
    case 'name': return dir(items.name);
    case 'priceCents': return dir(items.priceCents);
    case 'quantity': return dir(items.quantity);
    case 'sku': return dir(items.sku);
    case 'updatedAt': return dir(items.updatedAt);
    case 'createdAt':
    default: return dir(items.createdAt);
  }
}

export async function listItems(query, viewerUid) {
  try {
    const viewer = viewerUid ? await findUserByUid(viewerUid) : null;
    const viewerUserId = viewer?.id ?? null;

    const conditions = [];

    if (query.search && query.search.trim().length > 0) {
      const escaped = escapeLikePattern(query.search.trim());
      const pattern = `%${escaped}%`;
      const searchCond = or(
        ilike(items.name, pattern),
        ilike(items.sku, pattern),
        ilike(items.description, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }

    if (query.status) conditions.push(eq(items.status, query.status));

    if (query.category && query.category !== 'all') {
      if (/^\d+$/.test(query.category)) {
        conditions.push(eq(items.categoryId, Number(query.category)));
      } else {
        conditions.push(eq(categories.slug, query.category.toLowerCase()));
      }
    }

    if (query.owner === 'mine') {
      if (viewerUserId !== null) {
        conditions.push(eq(items.ownerId, viewerUserId));
      } else {
        conditions.push(sql`false`);
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [statsRow] = await db
      .select({
        totalItems: sql`count(*)::int`,
        totalUnits: sql`coalesce(sum(${items.quantity}), 0)::int`,
        inventoryValueCents: sql`coalesce(sum(${items.priceCents}::bigint * ${items.quantity}::bigint), 0)::text`,
        activeCount: sql`count(*) filter (where ${items.status} = 'active')::int`,
      })
      .from(items)
      .innerJoin(categories, eq(items.categoryId, categories.id))
      .where(whereClause);

    const total = statsRow?.totalItems ?? 0;
    const pagination = computePagination(total, query.page, query.limit);
    const orderExpr = buildSortExpression(query.sortBy, query.sortOrder);

    const rows = await db
      .select({
        id: items.id,
        sku: items.sku,
        name: items.name,
        description: items.description,
        categoryId: items.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        ownerId: items.ownerId,
        priceCents: items.priceCents,
        quantity: items.quantity,
        status: items.status,
        tags: items.tags,
        createdAt: items.createdAt,
        updatedAt: items.updatedAt,
      })
      .from(items)
      .innerJoin(categories, eq(items.categoryId, categories.id))
      .where(whereClause)
      .orderBy(orderExpr, asc(items.id))
      .limit(pagination.limit)
      .offset(pagination.offset);

    return {
      data: rows.map((row) => mapItemRow(row, viewerUserId)),
      pagination,
      summary: {
        totalItems: total,
        totalUnits: statsRow?.totalUnits ?? 0,
        inventoryValueCents: Number(statsRow?.inventoryValueCents ?? '0'),
        activeCount: statsRow?.activeCount ?? 0,
      },
    };
  } catch (error) {
    wrapDbError(error, 'Failed to query catalog items.');
  }
}

export async function getItemById(id, viewerUid) {
  try {
    const viewer = viewerUid ? await findUserByUid(viewerUid) : null;
    const viewerUserId = viewer?.id ?? null;

    const [row] = await db
      .select({
        id: items.id,
        sku: items.sku,
        name: items.name,
        description: items.description,
        categoryId: items.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        ownerId: items.ownerId,
        priceCents: items.priceCents,
        quantity: items.quantity,
        status: items.status,
        tags: items.tags,
        createdAt: items.createdAt,
        updatedAt: items.updatedAt,
      })
      .from(items)
      .innerJoin(categories, eq(items.categoryId, categories.id))
      .where(eq(items.id, id))
      .limit(1);

    return row ? mapItemRow(row, viewerUserId) : null;
  } catch (error) {
    wrapDbError(error, 'Failed to fetch catalog item.');
  }
}

export async function createItem(input, ownerId) {
  try {
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);

    if (!cat) {
      throw new RepositoryError(`Category ${input.categoryId} does not exist.`, 400, 'INVALID_CATEGORY');
    }

    const [inserted] = await db
      .insert(items)
      .values({
        sku: input.sku,
        name: input.name,
        description: input.description,
        categoryId: input.categoryId,
        ownerId,
        priceCents: input.priceCents,
        quantity: input.quantity,
        status: input.status,
        tags: input.tags,
      })
      .returning({ id: items.id });

    const created = await db
      .select({
        id: items.id,
        sku: items.sku,
        name: items.name,
        description: items.description,
        categoryId: items.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        ownerId: items.ownerId,
        priceCents: items.priceCents,
        quantity: items.quantity,
        status: items.status,
        tags: items.tags,
        createdAt: items.createdAt,
        updatedAt: items.updatedAt,
      })
      .from(items)
      .innerJoin(categories, eq(items.categoryId, categories.id))
      .where(eq(items.id, inserted.id))
      .limit(1);

    return mapItemRow(created[0], ownerId);
  } catch (error) {
    wrapDbError(error, 'Failed to create catalog item.');
  }
}

export async function updateItem(id, input, actorUserId) {
  try {
    const [existing] = await db
      .select({ id: items.id, ownerId: items.ownerId })
      .from(items)
      .where(eq(items.id, id))
      .limit(1);

    if (!existing) throw new RepositoryError('Item not found.', 404, 'NOT_FOUND');

    if (existing.ownerId === null) {
      throw new RepositoryError(
        'Seeded sample items are read-only. Create your own item to test updates.',
        403,
        'READ_ONLY_SAMPLE',
      );
    }

    if (existing.ownerId !== actorUserId) {
      throw new RepositoryError('You can only update items that you created.', 403, 'FORBIDDEN');
    }

    if (input.categoryId !== undefined) {
      const [cat] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.id, input.categoryId))
        .limit(1);
      if (!cat) {
        throw new RepositoryError(`Category ${input.categoryId} does not exist.`, 400, 'INVALID_CATEGORY');
      }
    }

    await db
      .update(items)
      .set({
        ...(input.sku !== undefined ? { sku: input.sku } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.priceCents !== undefined ? { priceCents: input.priceCents } : {}),
        ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {}),
        updatedAt: new Date(),
      })
      .where(eq(items.id, id));

    const [updated] = await db
      .select({
        id: items.id,
        sku: items.sku,
        name: items.name,
        description: items.description,
        categoryId: items.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        ownerId: items.ownerId,
        priceCents: items.priceCents,
        quantity: items.quantity,
        status: items.status,
        tags: items.tags,
        createdAt: items.createdAt,
        updatedAt: items.updatedAt,
      })
      .from(items)
      .innerJoin(categories, eq(items.categoryId, categories.id))
      .where(eq(items.id, id))
      .limit(1);

    return mapItemRow(updated, actorUserId);
  } catch (error) {
    wrapDbError(error, 'Failed to update catalog item.');
  }
}

export async function deleteItem(id, actorUserId) {
  try {
    const [existing] = await db
      .select({ id: items.id, ownerId: items.ownerId })
      .from(items)
      .where(eq(items.id, id))
      .limit(1);

    if (!existing) throw new RepositoryError('Item not found.', 404, 'NOT_FOUND');

    if (existing.ownerId === null) {
      throw new RepositoryError(
        'Seeded sample items are read-only. Create your own item to test deletion.',
        403,
        'READ_ONLY_SAMPLE',
      );
    }

    if (existing.ownerId !== actorUserId) {
      throw new RepositoryError('You can only delete items that you created.', 403, 'FORBIDDEN');
    }

    await db.delete(items).where(eq(items.id, id));
  } catch (error) {
    wrapDbError(error, 'Failed to delete catalog item.');
  }
}

export async function listCategories() {
  try {
    const rows = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        itemCount: sql`count(${items.id})::int`,
        totalUnits: sql`coalesce(sum(${items.quantity}), 0)::int`,
        createdAt: categories.createdAt,
      })
      .from(categories)
      .leftJoin(items, eq(items.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.name));

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      itemCount: row.itemCount,
      totalUnits: row.totalUnits,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    wrapDbError(error, 'Failed to list categories.');
  }
}

export async function createCategory(input) {
  try {
    const resolvedSlug = input.slug ?? slugifyCategoryName(input.name);
    if (!resolvedSlug || resolvedSlug.length < 2) {
      throw new RepositoryError('Could not generate a valid slug from category name.', 400, 'INVALID_SLUG');
    }

    const [row] = await db
      .insert(categories)
      .values({ name: input.name, slug: resolvedSlug, description: input.description })
      .returning();

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      itemCount: 0,
      totalUnits: 0,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    wrapDbError(error, 'Failed to create category.');
  }
}

export async function deleteCategory(id) {
  try {
    const [existing] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (!existing) throw new RepositoryError('Category not found.', 404, 'NOT_FOUND');

    await db.delete(categories).where(eq(categories.id, id));
  } catch (error) {
    wrapDbError(error, 'Failed to delete category.');
  }
}
