import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

/**
 * Category table — groups tasks into user-defined categories.
 */
export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(), // UUID
  name: text('name').notNull(),
  color: text('color').notNull().default('#6366f1'), // hex color
  icon: text('icon').default('folder'),
  sortOrder: integer('sort_order').default(0),
  createdAt: text('created_at'), // ISO datetime
});

/**
 * Task table — core task entity with soft-delete support.
 */
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(), // UUID
  title: text('title').notNull(),
  note: text('note'),
  categoryId: text('category_id').references(() => categories.id),
  dueDate: text('due_date'), // ISO datetime
  priority: text('priority', { enum: ['high', 'medium', 'low', 'none'] }).default('none'),
  isCompleted: integer('is_completed', { mode: 'boolean' }).default(false),
  completedAt: text('completed_at'), // ISO datetime
  repeatRule: text('repeat_rule'), // iCal RRULE string
  tags: text('tags'), // JSON array string
  deletedAt: text('deleted_at'), // soft delete timestamp
  createdAt: text('created_at'), // ISO datetime
  updatedAt: text('updated_at'), // ISO datetime
});

/**
 * SubTask table — checklist items within a task.
 */
export const subTasks = sqliteTable('sub_tasks', {
  id: text('id').primaryKey(), // UUID
  taskId: text('task_id').notNull().references(() => tasks.id),
  title: text('title').notNull(),
  isCompleted: integer('is_completed', { mode: 'boolean' }).default(false),
  sortOrder: integer('sort_order').default(0),
});

/**
 * Alarm table — reminders attached to tasks.
 */
export const alarms = sqliteTable('alarms', {
  id: text('id').primaryKey(), // UUID
  taskId: text('task_id').notNull().references(() => tasks.id),
  triggerAt: text('trigger_at').notNull(), // ISO datetime
  label: text('label'),
});

/**
 * Setting table — key-value store for app settings.
 */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value'),
});
