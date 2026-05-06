import { create } from 'zustand';
import { eq, asc } from 'drizzle-orm';
import { db, subTasks as subTasksTable } from '@/shared/database';
import type { SubTask } from '@/shared/types';
import { generateId } from '@/shared/utils/uuid';

interface SubTaskState {
  subTasks: Record<string, SubTask[]>;
  loadSubTasks: (taskId: string) => Promise<void>;
  addSubTask: (taskId: string, title: string) => Promise<SubTask>;
  updateSubTask: (id: string, updates: { title?: string; isCompleted?: boolean }) => Promise<void>;
  deleteSubTask: (id: string) => Promise<void>;
  toggleSubTaskComplete: (id: string) => Promise<void>;
  reorderSubTasks: (taskId: string, ids: string[]) => Promise<void>;
  getSubTaskProgress: (taskId: string) => { completed: number; total: number };
  getCompletionRatio: (taskId: string) => string;
}

function rowToSubTask(row: typeof subTasksTable.$inferSelect): SubTask {
  return {
    id: row.id,
    taskId: row.taskId,
    title: row.title,
    isCompleted: row.isCompleted ?? false,
    sortOrder: row.sortOrder ?? 0,
  };
}

export const useSubTaskStore = create<SubTaskState>()((set, get) => ({
  subTasks: {},

  loadSubTasks: async (taskId) => {
    try {
      const rows = await db
        .select()
        .from(subTasksTable)
        .where(eq(subTasksTable.taskId, taskId))
        .orderBy(asc(subTasksTable.sortOrder));

      set({
        subTasks: {
          ...get().subTasks,
          [taskId]: rows.map(rowToSubTask),
        },
      });
    } catch (e) {
      console.error('Failed to load subtasks:', e);
    }
  },

  addSubTask: async (taskId, title) => {
    const existing = get().subTasks[taskId] ?? [];
    const nextSortOrder = existing.length > 0
      ? Math.max(...existing.map((s) => s.sortOrder)) + 1
      : 0;

    const id = generateId();

    try {
      await db.insert(subTasksTable).values({
        id,
        taskId,
        title,
        sortOrder: nextSortOrder,
      });
    } catch (e) {
      console.error('Failed to add subtask:', e);
      throw e;
    }

    const subTask: SubTask = {
      id,
      taskId,
      title,
      isCompleted: false,
      sortOrder: nextSortOrder,
    };

    set({
      subTasks: {
        ...get().subTasks,
        [taskId]: [...existing, subTask],
      },
    });

    return subTask;
  },

  updateSubTask: async (id, updates) => {
    const dbUpdates: Record<string, unknown> = {};
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.isCompleted !== undefined) dbUpdates.isCompleted = updates.isCompleted;

    try {
      await db.update(subTasksTable).set(dbUpdates).where(eq(subTasksTable.id, id));
    } catch (e) {
      console.error('Failed to update subtask:', e);
      throw e;
    }

    const { subTasks } = get();
    const updated = { ...subTasks };
    for (const taskId of Object.keys(updated)) {
      updated[taskId] = updated[taskId].map((s) =>
        s.id === id ? { ...s, ...updates } : s,
      );
    }
    set({ subTasks: updated });
  },

  deleteSubTask: async (id) => {
    // Find the taskId before deleting
    const { subTasks } = get();
    let targetTaskId: string | null = null;
    for (const [taskId, subs] of Object.entries(subTasks)) {
      if (subs.some((s) => s.id === id)) {
        targetTaskId = taskId;
        break;
      }
    }

    try {
      await db.delete(subTasksTable).where(eq(subTasksTable.id, id));
    } catch (e) {
      console.error('Failed to delete subtask:', e);
      throw e;
    }

    if (targetTaskId) {
      set({
        subTasks: {
          ...subTasks,
          [targetTaskId]: subTasks[targetTaskId].filter((s) => s.id !== id),
        },
      });
    }
  },

  toggleSubTaskComplete: async (id) => {
    const { subTasks } = get();
    let current: SubTask | undefined;
    for (const subs of Object.values(subTasks)) {
      current = subs.find((s) => s.id === id);
      if (current) break;
    }
    if (!current) return;

    const isCompleted = !current.isCompleted;
    try {
      await db
        .update(subTasksTable)
        .set({ isCompleted })
        .where(eq(subTasksTable.id, id));
    } catch (e) {
      console.error('Failed to toggle subtask:', e);
      throw e;
    }

    const updated = { ...subTasks };
    for (const taskId of Object.keys(updated)) {
      updated[taskId] = updated[taskId].map((s) =>
        s.id === id ? { ...s, isCompleted } : s,
      );
    }
    set({ subTasks: updated });
  },

  reorderSubTasks: async (taskId, ids) => {
    try {
      const updates = ids.map((id, index) =>
        db
          .update(subTasksTable)
          .set({ sortOrder: index })
          .where(eq(subTasksTable.id, id)),
      );
      await Promise.all(updates);
    } catch (e) {
      console.error('Failed to reorder subtasks:', e);
      throw e;
    }

    const { subTasks } = get();
    const taskSubs = subTasks[taskId] ?? [];
    const orderMap = new Map(ids.map((id, index) => [id, index]));
    const reordered = [...taskSubs]
      .map((s) => (orderMap.has(s.id) ? { ...s, sortOrder: orderMap.get(s.id)! } : s))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    set({
      subTasks: {
        ...subTasks,
        [taskId]: reordered,
      },
    });
  },

  getSubTaskProgress: (taskId) => {
    const subs = get().subTasks[taskId] ?? [];
    return {
      completed: subs.filter((s) => s.isCompleted).length,
      total: subs.length,
    };
  },

  getCompletionRatio: (taskId) => {
    const { completed, total } = get().getSubTaskProgress(taskId);
    return `${completed}/${total}`;
  },
}));
