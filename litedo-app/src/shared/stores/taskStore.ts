import { create } from 'zustand';
import { eq, and, isNull, isNotNull, lt, asc } from 'drizzle-orm';
import {
  db,
  tasks as tasksTable,
  subTasks as subTasksTable,
  alarms as alarmsTable,
} from '@/shared/database';
import type { Task, Priority, CreateTaskInput, UpdateTaskInput } from '@/shared/types';
import { generateId } from '@/shared/utils/uuid';
import { nowISO } from '@/shared/utils/date';
import { shouldGenerateNext, generateNextTask } from '@/shared/utils/repeat';

interface TaskState {
  tasks: Task[];
  deletedTasks: Task[];
  isLoading: boolean;
  loadTasks: (categoryId?: string) => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<Task>;
  updateTask: (id: string, updates: UpdateTaskInput) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
  getTasksByCategory: (categoryId: string) => Task[];
  getCompletedTasks: () => Task[];
  getPendingTasks: () => Task[];
  getDeletedTasks: () => Promise<Task[]>;
  restoreTask: (id: string) => Promise<void>;
  permanentDeleteTask: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
}

function rowToTask(row: typeof tasksTable.$inferSelect): Task {
  return {
    id: row.id,
    title: row.title,
    note: row.note,
    categoryId: row.categoryId,
    dueDate: row.dueDate,
    priority: (row.priority ?? 'none') as Priority,
    isCompleted: row.isCompleted ?? false,
    completedAt: row.completedAt,
    repeatRule: row.repeatRule,
    tags: row.tags,
    deletedAt: row.deletedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** Number of days before soft-deleted tasks are permanently removed. */
const TRASH_RETENTION_DAYS = 30;

/**
 * Permanently deletes tasks that have been in the trash for more than TRASH_RETENTION_DAYS.
 */
async function cleanupExpiredTrash(): Promise<void> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - TRASH_RETENTION_DAYS);
  const cutoffISO = cutoff.toISOString();

  await db
    .delete(tasksTable)
    .where(and(isNotNull(tasksTable.deletedAt), lt(tasksTable.deletedAt, cutoffISO)));
}

export const useTaskStore = create<TaskState>()((set, get) => ({
  tasks: [],
  deletedTasks: [],
  isLoading: false,

  loadTasks: async (categoryId) => {
    set({ isLoading: true });
    try {
      // Auto-cleanup expired trash on every load
      await cleanupExpiredTrash();

      const conditions = [isNull(tasksTable.deletedAt)];
      if (categoryId && categoryId !== 'all') {
        conditions.push(eq(tasksTable.categoryId, categoryId));
      }

      const rows = await db
        .select()
        .from(tasksTable)
        .where(and(...conditions))
        .orderBy(asc(tasksTable.createdAt));

      set({ tasks: rows.map(rowToTask) });
    } finally {
      set({ isLoading: false });
    }
  },

  addTask: async (input) => {
    const id = generateId();
    const timestamp = nowISO();

    await db.insert(tasksTable).values({
      id,
      title: input.title,
      note: input.note ?? null,
      categoryId: input.categoryId ?? null,
      dueDate: input.dueDate ?? null,
      priority: input.priority ?? 'none',
      repeatRule: input.repeatRule ?? null,
      tags: input.tags ? JSON.stringify(input.tags) : null,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const task: Task = {
      id,
      title: input.title,
      note: input.note ?? null,
      categoryId: input.categoryId ?? null,
      dueDate: input.dueDate ?? null,
      priority: input.priority ?? 'none',
      isCompleted: false,
      completedAt: null,
      repeatRule: input.repeatRule ?? null,
      tags: input.tags ? JSON.stringify(input.tags) : null,
      deletedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    set({ tasks: [...get().tasks, task] });
    return task;
  },

  updateTask: async (id, updates) => {
    const dbUpdates: Record<string, unknown> = { updatedAt: nowISO() };
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.note !== undefined) dbUpdates.note = updates.note;
    if (updates.categoryId !== undefined) dbUpdates.categoryId = updates.categoryId;
    if (updates.dueDate !== undefined) dbUpdates.dueDate = updates.dueDate;
    if (updates.priority !== undefined) dbUpdates.priority = updates.priority;
    if (updates.isCompleted !== undefined) dbUpdates.isCompleted = updates.isCompleted;
    if (updates.repeatRule !== undefined) dbUpdates.repeatRule = updates.repeatRule;
    if (updates.tags !== undefined) {
      dbUpdates.tags = updates.tags ? JSON.stringify(updates.tags) : null;
    }

    await db.update(tasksTable).set(dbUpdates).where(eq(tasksTable.id, id));

    set({
      tasks: get().tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              ...updates,
              tags: updates.tags !== undefined
                ? updates.tags
                  ? JSON.stringify(updates.tags)
                  : null
                : t.tags,
              updatedAt: nowISO(),
            }
          : t,
      ),
    });
  },

  /**
   * Soft-deletes a task and cascades to subtasks and alarms.
   */
  deleteTask: async (id) => {
    const deletedAt = nowISO();

    // Soft-delete the task
    await db
      .update(tasksTable)
      .set({ deletedAt, updatedAt: deletedAt })
      .where(eq(tasksTable.id, id));

    // Cascade: delete associated subtasks
    await db.delete(subTasksTable).where(eq(subTasksTable.taskId, id));

    // Cascade: delete associated alarms
    await db.delete(alarmsTable).where(eq(alarmsTable.taskId, id));

    set({ tasks: get().tasks.filter((t) => t.id !== id) });
  },

  /**
   * Toggles task completion. For repeat tasks, generates the next occurrence
   * when completing.
   */
  toggleComplete: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;

    const isCompleted = !task.isCompleted;
    const completedAt = isCompleted ? nowISO() : null;
    const updatedAt = nowISO();

    await db
      .update(tasksTable)
      .set({ isCompleted, completedAt, updatedAt })
      .where(eq(tasksTable.id, id));

    // If completing a repeat task, generate the next occurrence
    if (isCompleted && shouldGenerateNext({ ...task, isCompleted: true })) {
      const nextData = generateNextTask({ ...task, isCompleted: true });
      if (nextData) {
        const newId = generateId();
        const timestamp = nowISO();

        await db.insert(tasksTable).values({
          id: newId,
          title: nextData.title,
          note: nextData.note,
          categoryId: nextData.categoryId,
          dueDate: nextData.dueDate,
          priority: nextData.priority,
          repeatRule: nextData.repeatRule,
          tags: nextData.tags,
          createdAt: timestamp,
          updatedAt: timestamp,
        });

        const newTask: Task = {
          ...nextData,
          id: newId,
          createdAt: timestamp,
          updatedAt: timestamp,
        };

        set({
          tasks: [
            ...get().tasks.map((t) =>
              t.id === id ? { ...t, isCompleted, completedAt, updatedAt } : t,
            ),
            newTask,
          ],
        });
        return;
      }
    }

    set({
      tasks: get().tasks.map((t) =>
        t.id === id ? { ...t, isCompleted, completedAt, updatedAt } : t,
      ),
    });
  },

  getTasksByCategory: (categoryId) => {
    return get().tasks.filter((t) => t.categoryId === categoryId);
  },

  getCompletedTasks: () => {
    return get().tasks.filter((t) => t.isCompleted);
  },

  getPendingTasks: () => {
    return get()
      .tasks.filter((t) => !t.isCompleted)
      .sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  },

  /**
   * Fetches all soft-deleted tasks (trash).
   */
  getDeletedTasks: async () => {
    const rows = await db
      .select()
      .from(tasksTable)
      .where(isNotNull(tasksTable.deletedAt))
      .orderBy(asc(tasksTable.deletedAt));

    const deleted = rows.map(rowToTask);
    set({ deletedTasks: deleted });
    return deleted;
  },

  /**
   * Restores a soft-deleted task by clearing its deletedAt timestamp.
   */
  restoreTask: async (id) => {
    await db
      .update(tasksTable)
      .set({ deletedAt: null, updatedAt: nowISO() })
      .where(eq(tasksTable.id, id));

    set({
      deletedTasks: get().deletedTasks.filter((t) => t.id !== id),
    });
  },

  /**
   * Permanently removes a task from the database.
   */
  permanentDeleteTask: async (id) => {
    // Also permanently delete associated subtasks and alarms
    await db.delete(subTasksTable).where(eq(subTasksTable.taskId, id));
    await db.delete(alarmsTable).where(eq(alarmsTable.taskId, id));
    await db.delete(tasksTable).where(eq(tasksTable.id, id));

    set({
      deletedTasks: get().deletedTasks.filter((t) => t.id !== id),
    });
  },

  /**
   * Permanently deletes all soft-deleted tasks (empty the trash).
   */
  emptyTrash: async () => {
    const deleted = get().deletedTasks;

    // Cascade delete subtasks and alarms for each deleted task
    for (const task of deleted) {
      await db.delete(subTasksTable).where(eq(subTasksTable.taskId, task.id));
      await db.delete(alarmsTable).where(eq(alarmsTable.taskId, task.id));
    }

    // Delete all soft-deleted tasks
    await db.delete(tasksTable).where(isNotNull(tasksTable.deletedAt));

    set({ deletedTasks: [] });
  },
}));
