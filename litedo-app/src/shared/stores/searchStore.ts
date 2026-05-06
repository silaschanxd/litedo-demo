import { create } from 'zustand';
import { like, or, and, isNull, eq } from 'drizzle-orm';
import {
  db,
  tasks as tasksTable,
  subTasks as subTasksTable,
  settings as settingsTable,
} from '@/shared/database';
import type { Task, Priority } from '@/shared/types';

const HISTORY_KEY = 'searchHistory';
const MAX_HISTORY = 10;

/** Indices of matching text within a field for highlighting. */
export interface MatchIndex {
  start: number;
  end: number;
}

/** A search result with match location metadata for highlighting. */
export interface SearchResult {
  task: Task;
  /** Where the match occurred: title, note, or subtask. */
  matchField: 'title' | 'note' | 'subtask';
  /** Character indices of the match within the matched field. */
  matchIndices: MatchIndex[];
  /** The subtask title if the match was in a subtask (null otherwise). */
  matchedSubtaskTitle: string | null;
}

interface SearchState {
  searchHistory: string[];
  searchResults: SearchResult[];
  isSearching: boolean;
  search: (query: string) => Promise<void>;
  loadSearchHistory: () => Promise<void>;
  clearSearchHistory: () => Promise<void>;
  removeFromHistory: (query: string) => Promise<void>;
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

/**
 * Find all occurrences of `query` (case-insensitive) within `text`.
 * Returns an array of { start, end } indices.
 */
function findMatchIndices(text: string | null, query: string): MatchIndex[] {
  if (!text || !query) return [];
  const lower = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const indices: MatchIndex[] = [];
  let pos = 0;
  while (pos < lower.length) {
    const idx = lower.indexOf(lowerQuery, pos);
    if (idx === -1) break;
    indices.push({ start: idx, end: idx + query.length });
    pos = idx + 1;
  }
  return indices;
}

/**
 * Rank search results by relevance:
 * title match (3) > note match (2) > subtask match (1)
 */
function getRelevanceScore(matchField: SearchResult['matchField']): number {
  switch (matchField) {
    case 'title':
      return 3;
    case 'note':
      return 2;
    case 'subtask':
      return 1;
  }
}

export const useSearchStore = create<SearchState>()((set, get) => ({
  searchHistory: [],
  searchResults: [],
  isSearching: false,

  search: async (query) => {
    const trimmed = query.trim();
    if (!trimmed) {
      set({ searchResults: [] });
      return;
    }

    set({ isSearching: true });
    try {
      const pattern = `%${trimmed}%`;
      const results: SearchResult[] = [];
      const seenTaskIds = new Set<string>();

      // Search tasks by title and note
      const taskRows = await db
        .select()
        .from(tasksTable)
        .where(
          and(
            isNull(tasksTable.deletedAt),
            or(
              like(tasksTable.title, pattern),
              like(tasksTable.note, pattern),
            ),
          ),
        );

      for (const row of taskRows) {
        const task = rowToTask(row);
        const titleMatches = findMatchIndices(task.title, trimmed);
        const noteMatches = findMatchIndices(task.note, trimmed);

        if (titleMatches.length > 0) {
          results.push({
            task,
            matchField: 'title',
            matchIndices: titleMatches,
            matchedSubtaskTitle: null,
          });
        } else if (noteMatches.length > 0) {
          results.push({
            task,
            matchField: 'note',
            matchIndices: noteMatches,
            matchedSubtaskTitle: null,
          });
        }
        seenTaskIds.add(task.id);
      }

      // Search subtasks and find their parent tasks
      const subtaskRows = await db
        .select()
        .from(subTasksTable)
        .where(like(subTasksTable.title, pattern));

      // Collect unique parent task IDs from matching subtasks
      const parentTaskIds = [
        ...new Set(subtaskRows.map((s) => s.taskId)),
      ].filter((id) => !seenTaskIds.has(id));

      if (parentTaskIds.length > 0) {
        // Fetch parent tasks (not deleted)
        const parentRows = await db
          .select()
          .from(tasksTable)
          .where(
            and(
              isNull(tasksTable.deletedAt),
              or(...parentTaskIds.map((id) => eq(tasksTable.id, id))),
            ),
          );

        for (const row of parentRows) {
          const task = rowToTask(row);
          if (seenTaskIds.has(task.id)) continue;

          // Find which subtask matched
          const matchingSubtask = subtaskRows.find((s) => s.taskId === task.id);
          if (matchingSubtask) {
            const subtaskMatches = findMatchIndices(matchingSubtask.title, trimmed);
            results.push({
              task,
              matchField: 'subtask',
              matchIndices: subtaskMatches,
              matchedSubtaskTitle: matchingSubtask.title,
            });
            seenTaskIds.add(task.id);
          }
        }
      }

      // Sort by relevance (higher score first), then by creation date descending
      results.sort((a, b) => {
        const scoreA = getRelevanceScore(a.matchField);
        const scoreB = getRelevanceScore(b.matchField);
        if (scoreA !== scoreB) return scoreB - scoreA;
        // Newer tasks first
        const dateA = a.task.createdAt ?? '';
        const dateB = b.task.createdAt ?? '';
        return dateB.localeCompare(dateA);
      });

      set({ searchResults: results });

      // Save to search history
      await addToHistory(trimmed);
    } finally {
      set({ isSearching: false });
    }
  },

  loadSearchHistory: async () => {
    const rows = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, HISTORY_KEY));

    if (rows.length > 0 && rows[0].value) {
      try {
        const history = JSON.parse(rows[0].value) as string[];
        set({ searchHistory: Array.isArray(history) ? history : [] });
      } catch {
        set({ searchHistory: [] });
      }
    }
  },

  clearSearchHistory: async () => {
    await db
      .delete(settingsTable)
      .where(eq(settingsTable.key, HISTORY_KEY));
    set({ searchHistory: [] });
  },

  removeFromHistory: async (query) => {
    const updated = get().searchHistory.filter((h) => h !== query);
    if (updated.length === 0) {
      await db
        .delete(settingsTable)
        .where(eq(settingsTable.key, HISTORY_KEY));
    } else {
      await db
        .update(settingsTable)
        .set({ value: JSON.stringify(updated) })
        .where(eq(settingsTable.key, HISTORY_KEY));
    }
    set({ searchHistory: updated });
  },
}));

/**
 * Helper: add a query to search history (max 10, most recent first).
 */
async function addToHistory(query: string): Promise<void> {
  const current = useSearchStore.getState().searchHistory;
  // Remove duplicate if exists, then prepend
  const filtered = current.filter((h) => h !== query);
  const updated = [query, ...filtered].slice(0, MAX_HISTORY);

  // Upsert: check if row exists
  const existing = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, HISTORY_KEY));

  if (existing.length > 0) {
    await db
      .update(settingsTable)
      .set({ value: JSON.stringify(updated) })
      .where(eq(settingsTable.key, HISTORY_KEY));
  } else {
    await db
      .insert(settingsTable)
      .values({ key: HISTORY_KEY, value: JSON.stringify(updated) });
  }

  useSearchStore.setState({ searchHistory: updated });
}
