/**
 * Tests for backup utility functions.
 *
 * The export/import functions depend on the database module.
 * We mock @/shared/database with our in-memory mock so tests run without SQLite.
 */

jest.mock('@/shared/database', () => require('@/test-utils/mockDb'));

import { exportToJSON, importFromJSON, exportToCSV, importFromCSV } from '../backup';
import {
  resetMockDb,
  seedTable,
  getTableRows,
  categories as categoriesTable,
  tasks as tasksTable,
  subTasks as subTasksTable,
  alarms as alarmsTable,
} from '@/test-utils/mockDb';

describe('backup utilities', () => {
  beforeEach(() => {
    resetMockDb();
  });

  describe('exportToJSON', () => {
    it('produces valid JSON with all fields', async () => {
      seedTable('categories', [
        { id: 'cat-1', name: 'Work', color: '#ff0000', icon: 'briefcase', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
      ]);
      seedTable('tasks', [
        {
          id: 'task-1', title: 'Test Task', note: 'A note', categoryId: 'cat-1',
          dueDate: '2026-05-05T10:00:00.000Z', priority: 'high', isCompleted: false,
          completedAt: null, repeatRule: null, tags: '["tag1"]', deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
      ]);
      seedTable('sub_tasks', [
        { id: 'sub-1', taskId: 'task-1', title: 'Subtask 1', isCompleted: false, sortOrder: 0 },
      ]);
      seedTable('alarms', [
        { id: 'alarm-1', taskId: 'task-1', triggerAt: '2026-05-05T09:00:00.000Z', label: 'Reminder' },
      ]);

      const json = await exportToJSON();
      const data = JSON.parse(json);

      expect(data.version).toBe(1);
      expect(data.exportedAt).toBeTruthy();
      expect(data.categories).toHaveLength(1);
      expect(data.categories[0].id).toBe('cat-1');
      expect(data.categories[0].name).toBe('Work');
      expect(data.tasks).toHaveLength(1);
      expect(data.tasks[0].id).toBe('task-1');
      expect(data.tasks[0].title).toBe('Test Task');
      expect(data.subTasks).toHaveLength(1);
      expect(data.subTasks[0].taskId).toBe('task-1');
      expect(data.alarms).toHaveLength(1);
      expect(data.alarms[0].taskId).toBe('task-1');
    });

    it('excludes soft-deleted tasks', async () => {
      seedTable('tasks', [
        {
          id: 'task-1', title: 'Active', note: null, categoryId: null,
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null, deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
        {
          id: 'task-2', title: 'Deleted', note: null, categoryId: null,
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null,
          deletedAt: '2026-05-02T00:00:00.000Z',
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-02T00:00:00.000Z',
        },
      ]);

      const json = await exportToJSON();
      const data = JSON.parse(json);

      expect(data.tasks).toHaveLength(1);
      expect(data.tasks[0].id).toBe('task-1');
    });

    it('returns valid JSON with empty tables', async () => {
      const json = await exportToJSON();
      const data = JSON.parse(json);

      expect(data.version).toBe(1);
      expect(data.categories).toEqual([]);
      expect(data.tasks).toEqual([]);
      expect(data.subTasks).toEqual([]);
      expect(data.alarms).toEqual([]);
    });
  });

  describe('importFromJSON', () => {
    it('imports categories and tasks correctly', async () => {
      const exportData = {
        version: 1,
        exportedAt: '2026-05-05T00:00:00.000Z',
        categories: [
          { id: 'cat-1', name: 'Imported', color: '#00ff00', icon: 'star', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        ],
        tasks: [
          {
            id: 'task-1', title: 'Imported Task', note: null, categoryId: 'cat-1',
            dueDate: null, priority: 'medium', isCompleted: false,
            completedAt: null, repeatRule: null, tags: null,
            createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
          },
        ],
        subTasks: [],
        alarms: [],
      };

      const result = await importFromJSON(JSON.stringify(exportData));

      expect(result.tasks).toBe(1);
      expect(result.categories).toBe(1);

      const cats = getTableRows('categories');
      expect(cats).toHaveLength(1);
      expect(cats[0].name).toBe('Imported');

      const tasksRows = getTableRows('tasks');
      expect(tasksRows).toHaveLength(1);
      expect(tasksRows[0].title).toBe('Imported Task');
    });

    it('upserts existing records', async () => {
      seedTable('categories', [
        { id: 'cat-1', name: 'Old Name', color: '#000000', icon: 'folder', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
      ]);

      const exportData = {
        version: 1,
        exportedAt: '2026-05-05T00:00:00.000Z',
        categories: [
          { id: 'cat-1', name: 'New Name', color: '#ffffff', icon: 'star', sortOrder: 1, createdAt: '2026-01-01T00:00:00.000Z' },
        ],
        tasks: [],
        subTasks: [],
        alarms: [],
      };

      await importFromJSON(JSON.stringify(exportData));

      const cats = getTableRows('categories');
      expect(cats).toHaveLength(1);
      expect(cats[0].name).toBe('New Name');
      expect(cats[0].color).toBe('#ffffff');
    });

    it('throws on invalid format (missing version)', async () => {
      const invalid = JSON.stringify({ tasks: [] });
      await expect(importFromJSON(invalid)).rejects.toThrow('Invalid export file format');
    });

    it('throws on invalid format (missing tasks)', async () => {
      const invalid = JSON.stringify({ version: 1 });
      await expect(importFromJSON(invalid)).rejects.toThrow('Invalid export file format');
    });

    it('imports subtasks and alarms', async () => {
      // First import a task so the subtask foreign key is satisfied
      seedTable('tasks', [
        {
          id: 'task-1', title: 'Parent', note: null, categoryId: null,
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null, deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
      ]);

      const exportData = {
        version: 1,
        exportedAt: '2026-05-05T00:00:00.000Z',
        categories: [],
        tasks: [
          {
            id: 'task-1', title: 'Parent', note: null, categoryId: null,
            dueDate: null, priority: 'none', isCompleted: false,
            completedAt: null, repeatRule: null, tags: null,
            createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
          },
        ],
        subTasks: [
          { id: 'sub-1', taskId: 'task-1', title: 'Sub 1', isCompleted: false, sortOrder: 0 },
        ],
        alarms: [
          { id: 'alarm-1', taskId: 'task-1', triggerAt: '2026-05-05T09:00:00.000Z', label: 'Wake up' },
        ],
      };

      await importFromJSON(JSON.stringify(exportData));

      const subs = getTableRows('sub_tasks');
      expect(subs.some((s) => s.id === 'sub-1')).toBe(true);

      const alarmRows = getTableRows('alarms');
      expect(alarmRows.some((a) => a.id === 'alarm-1')).toBe(true);
    });
  });

  describe('exportToCSV', () => {
    it('produces valid CSV with header', async () => {
      seedTable('tasks', [
        {
          id: 'task-1', title: 'Buy groceries', note: 'Milk, eggs', categoryId: 'cat-1',
          dueDate: '2026-05-10T00:00:00.000Z', priority: 'high', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null, deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
      ]);

      const csv = await exportToCSV();
      const lines = csv.split('\n');

      expect(lines[0]).toBe('id,title,note,category,dueDate,priority,isCompleted,createdAt');
      expect(lines).toHaveLength(2);
      expect(lines[1]).toContain('task-1');
      expect(lines[1]).toContain('Buy groceries');
    });

    it('excludes soft-deleted tasks', async () => {
      seedTable('tasks', [
        {
          id: 'task-1', title: 'Active', note: null, categoryId: null,
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null, deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
        {
          id: 'task-2', title: 'Deleted', note: null, categoryId: null,
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null,
          deletedAt: '2026-05-02T00:00:00.000Z',
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-02T00:00:00.000Z',
        },
      ]);

      const csv = await exportToCSV();
      const lines = csv.split('\n').filter((l) => l.trim().length > 0);
      // Header + 1 data row (deleted task excluded)
      expect(lines).toHaveLength(2);
    });

    it('escapes fields with commas', async () => {
      seedTable('tasks', [
        {
          id: 'task-1', title: 'Buy milk, eggs, bread', note: null, categoryId: null,
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null, deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
      ]);

      const csv = await exportToCSV();
      expect(csv).toContain('"Buy milk, eggs, bread"');
    });
  });

  describe('importFromCSV', () => {
    it('parses a valid CSV and imports tasks', async () => {
      const csv = [
        'id,title,note,category,dueDate,priority,isCompleted,createdAt',
        'csv-1,Task One,Note One,,2026-05-10T00:00:00.000Z,high,false,2026-05-01T00:00:00.000Z',
        'csv-2,Task Two,,,,none,false,2026-05-01T00:00:00.000Z',
      ].join('\n');

      const count = await importFromCSV(csv);
      expect(count).toBe(2);

      const tasksRows = getTableRows('tasks');
      expect(tasksRows).toHaveLength(2);
      expect(tasksRows.find((t) => t.id === 'csv-1')).toBeTruthy();
      expect(tasksRows.find((t) => t.id === 'csv-2')).toBeTruthy();
    });

    it('skips rows without a title', async () => {
      const csv = [
        'id,title,note',
        'csv-1,Valid Title,A note',
        'csv-2,,no title here',
      ].join('\n');

      const count = await importFromCSV(csv);
      expect(count).toBe(1);
    });

    it('throws on empty CSV', async () => {
      await expect(importFromCSV('')).rejects.toThrow('CSV file is empty');
    });

    it('throws when title column is missing', async () => {
      const csv = 'id,note\nrow-1,something';
      await expect(importFromCSV(csv)).rejects.toThrow('CSV must contain a "title" column');
    });

    it('handles quoted fields with commas', async () => {
      const csv = [
        'id,title,note',
        'csv-1,"Buy milk, eggs",A note',
      ].join('\n');

      const count = await importFromCSV(csv);
      expect(count).toBe(1);

      const tasksRows = getTableRows('tasks');
      expect(tasksRows[0].title).toBe('Buy milk, eggs');
    });

    it('upserts existing tasks', async () => {
      seedTable('tasks', [
        {
          id: 'csv-1', title: 'Old Title', note: null, categoryId: null,
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null, deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
      ]);

      const csv = [
        'id,title',
        'csv-1,New Title',
      ].join('\n');

      await importFromCSV(csv);

      const tasksRows = getTableRows('tasks');
      expect(tasksRows).toHaveLength(1);
      expect(tasksRows[0].title).toBe('New Title');
    });
  });
});
