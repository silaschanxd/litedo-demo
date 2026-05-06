/**
 * Tests for the categoryStore Zustand store.
 * Mocks @/shared/database with an in-memory implementation.
 */

jest.mock('@/shared/database', () => require('@/test-utils/mockDb'));

import { useCategoryStore } from '../categoryStore';
import { resetMockDb, seedTable, getTableRows } from '@/test-utils/mockDb';

describe('categoryStore', () => {
  beforeEach(() => {
    resetMockDb();
    // Reset the Zustand store state between tests
    useCategoryStore.setState({ categories: [], activeCategoryId: null });
  });

  describe('loadCategories', () => {
    it('seeds the default "All" category when none exists', async () => {
      await useCategoryStore.getState().loadCategories();

      const { categories } = useCategoryStore.getState();
      expect(categories.length).toBeGreaterThanOrEqual(1);

      const allCat = categories.find((c) => c.id === 'all');
      expect(allCat).toBeTruthy();
      expect(allCat!.name).toBe('全部');
    });

    it('does not duplicate the "All" category if it already exists', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
      ]);

      await useCategoryStore.getState().loadCategories();

      const { categories } = useCategoryStore.getState();
      const allCats = categories.filter((c) => c.id === 'all');
      expect(allCats).toHaveLength(1);
    });

    it('loads categories sorted by sortOrder', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-2', name: 'Work', color: '#ff0000', icon: 'briefcase', sortOrder: 2, createdAt: '2026-01-02T00:00:00.000Z' },
        { id: 'cat-1', name: 'Personal', color: '#00ff00', icon: 'user', sortOrder: 1, createdAt: '2026-01-03T00:00:00.000Z' },
      ]);

      await useCategoryStore.getState().loadCategories();

      const { categories } = useCategoryStore.getState();
      expect(categories).toHaveLength(3);
      expect(categories[0].sortOrder).toBeLessThanOrEqual(categories[1].sortOrder);
      expect(categories[1].sortOrder).toBeLessThanOrEqual(categories[2].sortOrder);
    });
  });

  describe('addCategory', () => {
    it('creates a new category entry', async () => {
      await useCategoryStore.getState().loadCategories(); // seed "All"
      const initialCount = useCategoryStore.getState().categories.length;

      const newCat = await useCategoryStore.getState().addCategory({
        name: 'Work',
        color: '#ff0000',
      });

      expect(newCat.name).toBe('Work');
      expect(newCat.color).toBe('#ff0000');
      expect(newCat.id).toBeTruthy();

      const { categories } = useCategoryStore.getState();
      expect(categories).toHaveLength(initialCount + 1);
    });

    it('uses default color when not specified', async () => {
      await useCategoryStore.getState().loadCategories();

      const newCat = await useCategoryStore.getState().addCategory({
        name: 'Default Color',
      });

      expect(newCat.color).toBe('#6366f1');
    });

    it('uses default icon when not specified', async () => {
      await useCategoryStore.getState().loadCategories();

      const newCat = await useCategoryStore.getState().addCategory({
        name: 'Default Icon',
      });

      expect(newCat.icon).toBe('folder');
    });

    it('uses provided sortOrder', async () => {
      await useCategoryStore.getState().loadCategories();

      const newCat = await useCategoryStore.getState().addCategory({
        name: 'Sorted',
        sortOrder: 5,
      });

      expect(newCat.sortOrder).toBe(5);
    });

    it('persists to the database', async () => {
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().addCategory({
        name: 'Persisted',
        color: '#abc123',
      });

      const dbRows = getTableRows('categories');
      const found = dbRows.find((r) => r.name === 'Persisted');
      expect(found).toBeTruthy();
      expect(found!.color).toBe('#abc123');
    });
  });

  describe('updateCategory', () => {
    it('modifies name and color', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-1', name: 'Old Name', color: '#000000', icon: 'folder', sortOrder: 1, createdAt: '2026-01-02T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().updateCategory('cat-1', {
        name: 'New Name',
        color: '#ffffff',
      });

      const cat = useCategoryStore.getState().categories.find((c) => c.id === 'cat-1');
      expect(cat!.name).toBe('New Name');
      expect(cat!.color).toBe('#ffffff');
    });

    it('persists updates to the database', async () => {
      seedTable('categories', [
        { id: 'cat-1', name: 'Old', color: '#000', icon: 'folder', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().updateCategory('cat-1', { name: 'Updated' });

      const dbRows = getTableRows('categories');
      expect(dbRows.find((r) => r.id === 'cat-1')!.name).toBe('Updated');
    });

    it('does not update the "All" category', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().updateCategory('all', { name: 'Hacked' });

      const cat = useCategoryStore.getState().categories.find((c) => c.id === 'all');
      expect(cat!.name).toBe('全部'); // unchanged
    });
  });

  describe('deleteCategory', () => {
    it('removes the category from the store', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-1', name: 'To Delete', color: '#ff0000', icon: 'folder', sortOrder: 1, createdAt: '2026-01-02T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().deleteCategory('cat-1');

      const cat = useCategoryStore.getState().categories.find((c) => c.id === 'cat-1');
      expect(cat).toBeUndefined();
    });

    it('moves tasks from deleted category to null categoryId', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-1', name: 'To Delete', color: '#ff0000', icon: 'folder', sortOrder: 1, createdAt: '2026-01-02T00:00:00.000Z' },
      ]);
      seedTable('tasks', [
        {
          id: 'task-1', title: 'In category', note: null, categoryId: 'cat-1',
          dueDate: null, priority: 'none', isCompleted: false,
          completedAt: null, repeatRule: null, tags: null, deletedAt: null,
          createdAt: '2026-05-01T00:00:00.000Z', updatedAt: '2026-05-01T00:00:00.000Z',
        },
      ]);
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().deleteCategory('cat-1');

      const dbTasks = getTableRows('tasks');
      expect(dbTasks[0].categoryId).toBeNull();
    });

    it('does not delete the "All" category', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().deleteCategory('all');

      expect(useCategoryStore.getState().categories.find((c) => c.id === 'all')).toBeTruthy();
    });

    it('resets activeCategoryId if it was the deleted category', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-1', name: 'To Delete', color: '#ff0000', icon: 'folder', sortOrder: 1, createdAt: '2026-01-02T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();
      useCategoryStore.setState({ activeCategoryId: 'cat-1' });

      await useCategoryStore.getState().deleteCategory('cat-1');

      expect(useCategoryStore.getState().activeCategoryId).toBeNull();
    });

    it('keeps activeCategoryId if it was a different category', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-1', name: 'Cat 1', color: '#ff0000', icon: 'folder', sortOrder: 1, createdAt: '2026-01-02T00:00:00.000Z' },
        { id: 'cat-2', name: 'Cat 2', color: '#00ff00', icon: 'folder', sortOrder: 2, createdAt: '2026-01-03T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();
      useCategoryStore.setState({ activeCategoryId: 'cat-2' });

      await useCategoryStore.getState().deleteCategory('cat-1');

      expect(useCategoryStore.getState().activeCategoryId).toBe('cat-2');
    });
  });

  describe('setActiveCategory', () => {
    it('changes the active category ID', () => {
      useCategoryStore.getState().setActiveCategory('cat-1');
      expect(useCategoryStore.getState().activeCategoryId).toBe('cat-1');
    });

    it('can be set to null', () => {
      useCategoryStore.getState().setActiveCategory('cat-1');
      useCategoryStore.getState().setActiveCategory(null);
      expect(useCategoryStore.getState().activeCategoryId).toBeNull();
    });
  });

  describe('reorderCategories', () => {
    it('updates sort order for reordered categories', async () => {
      seedTable('categories', [
        { id: 'all', name: '全部', color: '#6366f1', icon: 'layers', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-1', name: 'First', color: '#ff0000', icon: 'folder', sortOrder: 1, createdAt: '2026-01-02T00:00:00.000Z' },
        { id: 'cat-2', name: 'Second', color: '#00ff00', icon: 'folder', sortOrder: 2, createdAt: '2026-01-03T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();

      // Reorder: cat-2 first, then all, then cat-1
      await useCategoryStore.getState().reorderCategories(['cat-2', 'all', 'cat-1']);

      const { categories } = useCategoryStore.getState();
      expect(categories[0].id).toBe('cat-2');
      expect(categories[0].sortOrder).toBe(0);
      expect(categories[1].id).toBe('all');
      expect(categories[1].sortOrder).toBe(1);
      expect(categories[2].id).toBe('cat-1');
      expect(categories[2].sortOrder).toBe(2);
    });

    it('persists sort order to the database', async () => {
      seedTable('categories', [
        { id: 'cat-1', name: 'A', color: '#ff0000', icon: 'folder', sortOrder: 0, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'cat-2', name: 'B', color: '#00ff00', icon: 'folder', sortOrder: 1, createdAt: '2026-01-02T00:00:00.000Z' },
      ]);
      await useCategoryStore.getState().loadCategories();

      await useCategoryStore.getState().reorderCategories(['cat-2', 'cat-1']);

      const dbRows = getTableRows('categories');
      const cat2 = dbRows.find((r) => r.id === 'cat-2');
      const cat1 = dbRows.find((r) => r.id === 'cat-1');
      expect(cat2!.sortOrder).toBe(0);
      expect(cat1!.sortOrder).toBe(1);
    });
  });
});
