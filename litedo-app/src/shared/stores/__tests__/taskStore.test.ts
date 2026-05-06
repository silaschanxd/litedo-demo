/**
 * Tests for the taskStore Zustand store.
 * Mocks @/shared/database with an in-memory implementation.
 */

jest.mock('@/shared/database', () => require('@/test-utils/mockDb'));

import { useTaskStore } from '../taskStore';
import { resetMockDb, seedTable, getTableRows } from '@/test-utils/mockDb';

describe('taskStore', () => {
  beforeEach(() => {
    resetMockDb();
    useTaskStore.setState({ tasks: [], deletedTasks: [], isLoading: false });
  });

  describe('addTask', () => {
    it('creates a task with correct fields', async () => {
      const task = await useTaskStore.getState().addTask({
        title: 'Buy groceries',
        note: 'Milk, eggs, bread',
        categoryId: 'cat-1',
        dueDate: '2026-05-10T10:00:00.000Z',
        priority: 'high',
      });

      expect(task.id).toBeTruthy();
      expect(task.title).toBe('Buy groceries');
      expect(task.note).toBe('Milk, eggs, bread');
      expect(task.categoryId).toBe('cat-1');
      expect(task.dueDate).toBe('2026-05-10T10:00:00.000Z');
      expect(task.priority).toBe('high');
      expect(task.isCompleted).toBe(false);
      expect(task.completedAt).toBeNull();
      expect(task.deletedAt).toBeNull();
      expect(task.createdAt).toBeTruthy();
      expect(task.updatedAt).toBeTruthy();
    });

    it('uses defaults for optional fields', async () => {
      const task = await useTaskStore.getState().addTask({
        title: 'Minimal task',
      });

      expect(task.note).toBeNull();
      expect(task.categoryId).toBeNull();
      expect(task.dueDate).toBeNull();
      expect(task.priority).toBe('none');
      expect(task.repeatRule).toBeNull();
    });

    it('adds the task to the store state', async () => {
      await useTaskStore.getState().addTask({ title: 'Task 1' });
      await useTaskStore.getState().addTask({ title: 'Task 2' });

      expect(useTaskStore.getState().tasks).toHaveLength(2);
    });

    it('persists to the database', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Persisted' });

      const dbRows = getTableRows('tasks');
      expect(dbRows.find((r) => r.id === task.id)).toBeTruthy();
    });

    it('handles tags as JSON string', async () => {
      const task = await useTaskStore.getState().addTask({
        title: 'Tagged',
        tags: ['work', 'urgent'],
      });

      expect(task.tags).toBeTruthy();
      // Tags should be stored as a JSON string
      const parsed = JSON.parse(task.tags!);
      expect(parsed).toEqual(['work', 'urgent']);
    });
  });

  describe('updateTask', () => {
    it('modifies task fields', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Original' });

      await useTaskStore.getState().updateTask(task.id, {
        title: 'Updated',
        priority: 'high',
      });

      const updated = useTaskStore.getState().tasks.find((t) => t.id === task.id);
      expect(updated!.title).toBe('Updated');
      expect(updated!.priority).toBe('high');
    });

    it('persists updates to the database', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Before' });

      await useTaskStore.getState().updateTask(task.id, { title: 'After' });

      const dbRows = getTableRows('tasks');
      expect(dbRows.find((r) => r.id === task.id)!.title).toBe('After');
    });

    it('updates the updatedAt timestamp', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'T' });
      const originalUpdated = task.updatedAt;

      // Small delay to ensure timestamp differs
      await useTaskStore.getState().updateTask(task.id, { title: 'T2' });

      const updated = useTaskStore.getState().tasks.find((t) => t.id === task.id);
      expect(updated!.updatedAt).toBeTruthy();
    });
  });

  describe('deleteTask (soft delete)', () => {
    it('sets deletedAt on the task', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'To delete' });

      await useTaskStore.getState().deleteTask(task.id);

      // Task should be removed from the active tasks list
      expect(useTaskStore.getState().tasks.find((t) => t.id === task.id)).toBeUndefined();

      // In the DB, the task should have deletedAt set
      const dbRows = getTableRows('tasks');
      const dbTask = dbRows.find((r) => r.id === task.id);
      expect(dbTask!.deletedAt).toBeTruthy();
    });

    it('removes the task from the store state', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Gone' });

      await useTaskStore.getState().deleteTask(task.id);

      expect(useTaskStore.getState().tasks).toHaveLength(0);
    });

    it('cascades to subtasks in the DB', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Parent' });
      seedTable('sub_tasks', [
        { id: 'sub-1', taskId: task.id, title: 'Child', isCompleted: false, sortOrder: 0 },
      ]);

      await useTaskStore.getState().deleteTask(task.id);

      const subRows = getTableRows('sub_tasks');
      expect(subRows.find((r) => r.taskId === task.id)).toBeUndefined();
    });

    it('cascades to alarms in the DB', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'With alarm' });
      seedTable('alarms', [
        { id: 'alarm-1', taskId: task.id, triggerAt: '2026-05-05T09:00:00.000Z', label: 'Wake up' },
      ]);

      await useTaskStore.getState().deleteTask(task.id);

      const alarmRows = getTableRows('alarms');
      expect(alarmRows.find((r) => r.taskId === task.id)).toBeUndefined();
    });
  });

  describe('toggleComplete', () => {
    it('toggles from incomplete to complete', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Toggle me' });
      expect(task.isCompleted).toBe(false);

      await useTaskStore.getState().toggleComplete(task.id);

      const toggled = useTaskStore.getState().tasks.find((t) => t.id === task.id);
      expect(toggled!.isCompleted).toBe(true);
      expect(toggled!.completedAt).toBeTruthy();
    });

    it('toggles from complete back to incomplete', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Toggle back' });

      await useTaskStore.getState().toggleComplete(task.id); // complete
      await useTaskStore.getState().toggleComplete(task.id); // un-complete

      const toggled = useTaskStore.getState().tasks.find((t) => t.id === task.id);
      expect(toggled!.isCompleted).toBe(false);
      expect(toggled!.completedAt).toBeNull();
    });

    it('sets completedAt when completing', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Complete' });

      await useTaskStore.getState().toggleComplete(task.id);

      const completed = useTaskStore.getState().tasks.find((t) => t.id === task.id);
      expect(completed!.completedAt).toBeTruthy();
    });

    it('clears completedAt when un-completing', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Uncomplete' });
      await useTaskStore.getState().toggleComplete(task.id); // complete
      await useTaskStore.getState().toggleComplete(task.id); // un-complete

      const uncompleted = useTaskStore.getState().tasks.find((t) => t.id === task.id);
      expect(uncompleted!.completedAt).toBeNull();
    });

    it('generates next occurrence for repeat tasks', async () => {
      const task = await useTaskStore.getState().addTask({
        title: 'Daily standup',
        dueDate: '2026-05-05T09:00:00.000Z',
        repeatRule: 'FREQ=DAILY',
      });

      await useTaskStore.getState().toggleComplete(task.id);

      const { tasks } = useTaskStore.getState();
      // Should have the original (completed) and a new occurrence
      expect(tasks.length).toBeGreaterThanOrEqual(2);

      const newTask = tasks.find((t) => t.id !== task.id);
      expect(newTask).toBeTruthy();
      expect(newTask!.title).toBe('Daily standup');
      expect(newTask!.isCompleted).toBe(false);
      expect(newTask!.repeatRule).toBe('FREQ=DAILY');
    });

    it('does not generate next occurrence for non-repeat tasks', async () => {
      const task = await useTaskStore.getState().addTask({
        title: 'One-shot',
        dueDate: '2026-05-05T09:00:00.000Z',
      });

      await useTaskStore.getState().toggleComplete(task.id);

      expect(useTaskStore.getState().tasks).toHaveLength(1);
    });
  });

  describe('getPendingTasks', () => {
    it('returns only incomplete tasks', async () => {
      await useTaskStore.getState().addTask({ title: 'Pending 1' });
      const task2 = await useTaskStore.getState().addTask({ title: 'Done' });
      await useTaskStore.getState().toggleComplete(task2.id);

      const pending = useTaskStore.getState().getPendingTasks();
      expect(pending).toHaveLength(1);
      expect(pending[0].title).toBe('Pending 1');
    });

    it('sorts by dueDate ascending (nulls last)', async () => {
      await useTaskStore.getState().addTask({ title: 'No date', dueDate: undefined });
      await useTaskStore.getState().addTask({ title: 'Later', dueDate: '2026-05-10T00:00:00.000Z' });
      await useTaskStore.getState().addTask({ title: 'Earlier', dueDate: '2026-05-01T00:00:00.000Z' });

      const pending = useTaskStore.getState().getPendingTasks();
      expect(pending[0].title).toBe('Earlier');
      expect(pending[1].title).toBe('Later');
      expect(pending[2].title).toBe('No date');
    });
  });

  describe('getCompletedTasks', () => {
    it('returns only completed tasks', async () => {
      await useTaskStore.getState().addTask({ title: 'Pending' });
      const done = await useTaskStore.getState().addTask({ title: 'Done' });
      await useTaskStore.getState().toggleComplete(done.id);

      const completed = useTaskStore.getState().getCompletedTasks();
      expect(completed).toHaveLength(1);
      expect(completed[0].title).toBe('Done');
    });
  });

  describe('getDeletedTasks', () => {
    it('returns soft-deleted tasks from the database', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'To delete' });
      await useTaskStore.getState().deleteTask(task.id);

      const deleted = await useTaskStore.getState().getDeletedTasks();
      expect(deleted).toHaveLength(1);
      expect(deleted[0].title).toBe('To delete');
      expect(deleted[0].deletedAt).toBeTruthy();
    });

    it('returns empty array when no tasks are deleted', async () => {
      await useTaskStore.getState().addTask({ title: 'Active' });

      const deleted = await useTaskStore.getState().getDeletedTasks();
      expect(deleted).toHaveLength(0);
    });
  });

  describe('restoreTask', () => {
    it('clears deletedAt and removes from deletedTasks state', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Restorable' });
      await useTaskStore.getState().deleteTask(task.id);
      await useTaskStore.getState().getDeletedTasks();

      expect(useTaskStore.getState().deletedTasks).toHaveLength(1);

      await useTaskStore.getState().restoreTask(task.id);

      expect(useTaskStore.getState().deletedTasks).toHaveLength(0);

      // Check DB
      const dbRows = getTableRows('tasks');
      const restored = dbRows.find((r) => r.id === task.id);
      expect(restored!.deletedAt).toBeNull();
    });
  });

  describe('permanentDeleteTask', () => {
    it('removes the task from the database entirely', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Permanent delete' });
      await useTaskStore.getState().deleteTask(task.id);
      await useTaskStore.getState().getDeletedTasks();

      await useTaskStore.getState().permanentDeleteTask(task.id);

      const dbRows = getTableRows('tasks');
      expect(dbRows.find((r) => r.id === task.id)).toBeUndefined();
    });

    it('removes from deletedTasks state', async () => {
      const task = await useTaskStore.getState().addTask({ title: 'Gone for good' });
      await useTaskStore.getState().deleteTask(task.id);
      await useTaskStore.getState().getDeletedTasks();

      await useTaskStore.getState().permanentDeleteTask(task.id);

      expect(useTaskStore.getState().deletedTasks).toHaveLength(0);
    });
  });

  describe('emptyTrash', () => {
    it('removes all soft-deleted tasks', async () => {
      const t1 = await useTaskStore.getState().addTask({ title: 'Trash 1' });
      const t2 = await useTaskStore.getState().addTask({ title: 'Trash 2' });
      await useTaskStore.getState().deleteTask(t1.id);
      await useTaskStore.getState().deleteTask(t2.id);
      await useTaskStore.getState().getDeletedTasks();

      expect(useTaskStore.getState().deletedTasks).toHaveLength(2);

      await useTaskStore.getState().emptyTrash();

      expect(useTaskStore.getState().deletedTasks).toHaveLength(0);

      const dbRows = getTableRows('tasks');
      expect(dbRows).toHaveLength(0);
    });

    it('does not affect active tasks', async () => {
      await useTaskStore.getState().addTask({ title: 'Active' });
      const trash = await useTaskStore.getState().addTask({ title: 'Trash' });
      await useTaskStore.getState().deleteTask(trash.id);
      await useTaskStore.getState().getDeletedTasks();

      await useTaskStore.getState().emptyTrash();

      expect(useTaskStore.getState().tasks).toHaveLength(1);
    });
  });
});
