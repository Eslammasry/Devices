import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').unique(),
  username: text('username').notNull().unique(),
  password: text('password'),
  role: text('role').notNull().default('employee'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  category: text('category').notNull(),
  quantity: integer('quantity').notNull().default(0),
  unit: text('unit').notNull().default('Piece'),
  description: text('description').default(''),
  imageUrl: text('image_url').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const loans = pgTable('loans', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  productName: text('product_name').notNull(),
  quantity: integer('quantity').notNull().default(1),
  recipientName: text('recipient_name').notNull(),
  recipientPhone: text('recipient_phone').notNull(),
  usageDuration: text('usage_duration').notNull(),
  notes: text('notes').default(''),
  status: text('status').notNull().default('active'),
  issuedByUserId: integer('issued_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  issuedByUsername: text('issued_by_username').notNull().default('System'),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  returnedAt: timestamp('returned_at'),
  returnedByUsername: text('returned_by_username'),
  returnNotes: text('return_notes').default(''),
});

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  usernameSnapshot: text('username_snapshot').notNull().default('System'),
  productName: text('product_name').notNull(),
  actionType: text('action_type').notNull(),
  quantityChange: integer('quantity_change'),
  details: text('details').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  activityLogs: many(activityLogs),
  loans: many(loans),
}));

export const productsRelations = relations(products, ({ many }) => ({
  loans: many(loans),
}));

export const loansRelations = relations(loans, ({ one }) => ({
  product: one(products, {
    fields: [loans.productId],
    references: [products.id],
  }),
  issuedBy: one(users, {
    fields: [loans.issuedByUserId],
    references: [users.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

export type UserRow = typeof users.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type LoanRow = typeof loans.$inferSelect;
export type ActivityLogRow = typeof activityLogs.$inferSelect;
