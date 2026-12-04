import { relations } from 'drizzle-orm';
import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Users table authenticated via Firebase Auth
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Wall preview designs created by users
export const designs = pgTable('designs', {
  id: text('id').primaryKey(),
  userUid: text('user_uid')
    .references(() => users.uid)
    .notNull(),
  title: text('title').notNull(),
  previewUrl: text('preview_url').notNull(),
  roomImageUrl: text('room_image_url'),
  layers: text('layers').notNull(), // JSON stringified layer details
  createdAt: timestamp('created_at').defaultNow(),
});

// Quotation & material inquiries
export const inquiries = pgTable('inquiries', {
  id: text('id').primaryKey(),
  userUid: text('user_uid').references(() => users.uid),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  wallSize: text('wall_size'),
  message: text('message'),
  materialSummary: text('material_summary'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  designs: many(designs),
  inquiries: many(inquiries),
}));

export const designsRelations = relations(designs, ({ one }) => ({
  user: one(users, {
    fields: [designs.userUid],
    references: [users.uid],
  }),
}));

export const inquiriesRelations = relations(inquiries, ({ one }) => ({
  user: one(users, {
    fields: [inquiries.userUid],
    references: [users.uid],
  }),
}));
