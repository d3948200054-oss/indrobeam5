import { relations, sql } from 'drizzle-orm';
import {
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const itemStatusEnum = pgEnum('item_status', ['active', 'draft', 'archived']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 80 }).notNull().unique(),
  slug: varchar('slug', { length: 80 }).notNull().unique(),
  description: text('description').default('').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const items = pgTable(
  'items',
  {
    id: serial('id').primaryKey(),
    sku: varchar('sku', { length: 40 }).notNull().unique(),
    name: varchar('name', { length: 140 }).notNull(),
    description: text('description').default('').notNull(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    ownerId: integer('owner_id').references(() => users.id, { onDelete: 'set null' }),
    priceCents: integer('price_cents').notNull(),
    quantity: integer('quantity').notNull().default(0),
    status: itemStatusEnum('status').notNull().default('active'),
    tags: text('tags')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('items_category_id_idx').on(table.categoryId),
    index('items_status_idx').on(table.status),
    index('items_created_at_idx').on(table.createdAt),
    index('items_name_idx').on(table.name),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  items: many(items),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  items: many(items),
}));

export const itemsRelations = relations(items, ({ one }) => ({
  category: one(categories, {
    fields: [items.categoryId],
    references: [categories.id],
  }),
  owner: one(users, {
    fields: [items.ownerId],
    references: [users.id],
  }),
}));
