import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import { db, categories as categoriesTable, tasks as tasksTable } from '@/shared/database';
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@/shared/types';
import { generateId } from '@/shared/utils/uuid';
import { nowISO } from '@/shared/utils/date';

const DEFAULT_CATEGORY: Category = {
  id: 'all',
  name: '全部',
  color: '#6366f1',
  icon: 'layers',
  sortOrder: 0,
  createdAt: null,
};

interface CategoryState {
  categories: Category[];
  activeCategoryId: string | null;
  loadCategories: () => Promise<void>;
  addCategory: (input: CreateCategoryInput) => Promise<Category>;
  updateCategory: (id: string, updates: UpdateCategoryInput) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  setActiveCategory: (id: string | null) => void;
  reorderCategories: (ids: string[]) => Promise<void>;
}

export const useCategoryStore = create<CategoryState>()((set, get) => ({
  categories: [],
  activeCategoryId: null,

  loadCategories: async () => {
    try {
      const existing = await db.select().from(categoriesTable).where(eq(categoriesTable.id, 'all'));
      if (existing.length === 0) {
        await db.insert(categoriesTable).values({
          id: DEFAULT_CATEGORY.id,
          name: DEFAULT_CATEGORY.name,
          color: DEFAULT_CATEGORY.color,
          icon: DEFAULT_CATEGORY.icon,
          sortOrder: 0,
          createdAt: nowISO(),
        });
      }

      const rows = await db.select().from(categoriesTable).orderBy(categoriesTable.sortOrder);

      const categories: Category[] = rows.map((row) => ({
        id: row.id,
        name: row.name,
        color: row.color ?? '#6366f1',
        icon: row.icon ?? 'folder',
        sortOrder: row.sortOrder ?? 0,
        createdAt: row.createdAt,
      }));

      set({ categories });
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  },

  addCategory: async (input) => {
    const { categories } = get();
    const id = generateId();
    const sortOrder = input.sortOrder ?? categories.length;

    try {
      await db.insert(categoriesTable).values({
        id,
        name: input.name,
        color: input.color ?? '#6366f1',
        icon: input.icon ?? 'folder',
        sortOrder,
        createdAt: nowISO(),
      });
    } catch (e) {
      console.error('Failed to add category:', e);
      throw e;
    }

    const category: Category = {
      id,
      name: input.name,
      color: input.color ?? '#6366f1',
      icon: input.icon ?? 'folder',
      sortOrder,
      createdAt: nowISO(),
    };

    set({ categories: [...categories, category].sort((a, b) => a.sortOrder - b.sortOrder) });
    return category;
  },

  updateCategory: async (id, updates) => {
    if (id === 'all') return;

    try {
      await db
        .update(categoriesTable)
        .set({
          ...(updates.name !== undefined && { name: updates.name }),
          ...(updates.color !== undefined && { color: updates.color }),
          ...(updates.icon !== undefined && { icon: updates.icon }),
          ...(updates.sortOrder !== undefined && { sortOrder: updates.sortOrder }),
        })
        .where(eq(categoriesTable.id, id));
    } catch (e) {
      console.error('Failed to update category:', e);
      throw e;
    }

    set({
      categories: get().categories.map((c) =>
        c.id === id ? { ...c, ...updates } : c,
      ),
    });
  },

  deleteCategory: async (id) => {
    if (id === 'all') return;

    try {
      // Move tasks from this category to "All" before deleting
      await db
        .update(tasksTable)
        .set({ categoryId: null })
        .where(eq(tasksTable.categoryId, id));

      await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
    } catch (e) {
      console.error('Failed to delete category:', e);
      throw e;
    }

    set({
      categories: get().categories.filter((c) => c.id !== id),
      activeCategoryId: get().activeCategoryId === id ? null : get().activeCategoryId,
    });
  },

  setActiveCategory: (id) => {
    set({ activeCategoryId: id });
  },

  reorderCategories: async (ids) => {
    try {
      const updates = ids.map((id, index) =>
        db
          .update(categoriesTable)
          .set({ sortOrder: index })
          .where(eq(categoriesTable.id, id)),
      );
      await Promise.all(updates);
    } catch (e) {
      console.error('Failed to reorder categories:', e);
      throw e;
    }

    const { categories } = get();
    const orderMap = new Map(ids.map((id, index) => [id, index]));
    set({
      categories: [...categories]
        .map((c) => (orderMap.has(c.id) ? { ...c, sortOrder: orderMap.get(c.id)! } : c))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    });
  },
}));
