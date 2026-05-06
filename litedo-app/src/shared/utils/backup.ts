import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { db, tasks, categories, subTasks, alarms } from '@/shared/database';
import { isNull } from 'drizzle-orm';
import { generateId } from './uuid';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The shape of the JSON export file. */
interface ExportData {
  version: number;
  exportedAt: string;
  categories: Array<{
    id: string;
    name: string;
    color: string;
    icon: string | null;
    sortOrder: number;
    createdAt: string | null;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    note: string | null;
    categoryId: string | null;
    dueDate: string | null;
    priority: string | null;
    isCompleted: boolean;
    completedAt: string | null;
    repeatRule: string | null;
    tags: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  }>;
  subTasks: Array<{
    id: string;
    taskId: string;
    title: string;
    isCompleted: boolean;
    sortOrder: number;
  }>;
  alarms: Array<{
    id: string;
    taskId: string;
    triggerAt: string;
    label: string | null;
  }>;
}

// ---------------------------------------------------------------------------
// JSON Export
// ---------------------------------------------------------------------------

/**
 * Export all tasks, categories, subtasks, and alarms to a JSON string.
 * Excludes soft-deleted tasks.
 */
export async function exportToJSON(): Promise<string> {
  const [taskRows, categoryRows, subtaskRows, alarmRows] = await Promise.all([
    db.select().from(tasks).where(isNull(tasks.deletedAt)),
    db.select().from(categories),
    db.select().from(subTasks),
    db.select().from(alarms),
  ]);

  const data: ExportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    categories: categoryRows.map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      icon: c.icon,
      sortOrder: c.sortOrder ?? 0,
      createdAt: c.createdAt,
    })),
    tasks: taskRows.map((t) => ({
      id: t.id,
      title: t.title,
      note: t.note,
      categoryId: t.categoryId,
      dueDate: t.dueDate,
      priority: t.priority,
      isCompleted: t.isCompleted ?? false,
      completedAt: t.completedAt,
      repeatRule: t.repeatRule,
      tags: t.tags,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    })),
    subTasks: subtaskRows.map((s) => ({
      id: s.id,
      taskId: s.taskId,
      title: s.title,
      isCompleted: s.isCompleted ?? false,
      sortOrder: s.sortOrder ?? 0,
    })),
    alarms: alarmRows.map((a) => ({
      id: a.id,
      taskId: a.taskId,
      triggerAt: a.triggerAt,
      label: a.label,
    })),
  };

  return JSON.stringify(data, null, 2);
}

// ---------------------------------------------------------------------------
// CSV Export
// ---------------------------------------------------------------------------

/** Escape a CSV field (wrap in quotes if it contains commas, quotes, or newlines). */
function csvEscape(value: string | null | boolean): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Export tasks (excluding soft-deleted) to a CSV string.
 * Columns: id, title, note, category, dueDate, priority, isCompleted, createdAt
 */
export async function exportToCSV(): Promise<string> {
  const taskRows = await db.select().from(tasks).where(isNull(tasks.deletedAt));

  const header = 'id,title,note,category,dueDate,priority,isCompleted,createdAt';
  const rows = taskRows.map((t) =>
    [
      csvEscape(t.id),
      csvEscape(t.title),
      csvEscape(t.note),
      csvEscape(t.categoryId),
      csvEscape(t.dueDate),
      csvEscape(t.priority),
      csvEscape(t.isCompleted ?? false),
      csvEscape(t.createdAt),
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

// ---------------------------------------------------------------------------
// JSON Import
// ---------------------------------------------------------------------------

/**
 * Import data from a JSON export string. Existing records with the same ID
 * are updated (upsert). Returns the count of imported tasks and categories.
 */
export async function importFromJSON(
  json: string,
): Promise<{ tasks: number; categories: number }> {
  const data: ExportData = JSON.parse(json);

  if (!data.version || !data.tasks) {
    throw new Error('Invalid export file format');
  }

  let importedCategories = 0;
  let importedTasks = 0;

  // Import categories first (tasks reference them)
  if (data.categories) {
    for (const cat of data.categories) {
      await db
        .insert(categories)
        .values({
          id: cat.id,
          name: cat.name,
          color: cat.color,
          icon: cat.icon ?? 'folder',
          sortOrder: cat.sortOrder ?? 0,
          createdAt: cat.createdAt,
        })
        .onConflictDoUpdate({
          target: categories.id,
          set: {
            name: cat.name,
            color: cat.color,
            icon: cat.icon ?? 'folder',
            sortOrder: cat.sortOrder ?? 0,
          },
        });
      importedCategories++;
    }
  }

  // Import tasks
  for (const task of data.tasks) {
    await db
      .insert(tasks)
      .values({
        id: task.id,
        title: task.title,
        note: task.note,
        categoryId: task.categoryId,
        dueDate: task.dueDate,
        priority: (task.priority as 'high' | 'medium' | 'low' | 'none') ?? 'none',
        isCompleted: task.isCompleted,
        completedAt: task.completedAt,
        repeatRule: task.repeatRule,
        tags: task.tags,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      })
      .onConflictDoUpdate({
        target: tasks.id,
        set: {
          title: task.title,
          note: task.note,
          categoryId: task.categoryId,
          dueDate: task.dueDate,
          priority: (task.priority as 'high' | 'medium' | 'low' | 'none') ?? 'none',
          isCompleted: task.isCompleted,
          completedAt: task.completedAt,
          repeatRule: task.repeatRule,
          tags: task.tags,
          updatedAt: new Date().toISOString(),
        },
      });
    importedTasks++;
  }

  // Import subtasks
  if (data.subTasks) {
    for (const sub of data.subTasks) {
      await db
        .insert(subTasks)
        .values({
          id: sub.id,
          taskId: sub.taskId,
          title: sub.title,
          isCompleted: sub.isCompleted,
          sortOrder: sub.sortOrder ?? 0,
        })
        .onConflictDoUpdate({
          target: subTasks.id,
          set: {
            title: sub.title,
            isCompleted: sub.isCompleted,
            sortOrder: sub.sortOrder ?? 0,
          },
        });
    }
  }

  // Import alarms
  if (data.alarms) {
    for (const alarm of data.alarms) {
      await db
        .insert(alarms)
        .values({
          id: alarm.id,
          taskId: alarm.taskId,
          triggerAt: alarm.triggerAt,
          label: alarm.label,
        })
        .onConflictDoUpdate({
          target: alarms.id,
          set: {
            triggerAt: alarm.triggerAt,
            label: alarm.label,
          },
        });
    }
  }

  return { tasks: importedTasks, categories: importedCategories };
}

// ---------------------------------------------------------------------------
// CSV Import
// ---------------------------------------------------------------------------

/**
 * Import tasks from a CSV string.
 * Expected columns: id, title, note, category, dueDate, priority, isCompleted, createdAt
 * Returns the count of imported tasks.
 */
export async function importFromCSV(csv: string): Promise<number> {
  const lines = csv.split('\n').filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV file is empty or has no data rows');
  }

  // Parse header to determine column indices
  const header = parseCSVLine(lines[0]);
  const colMap: Record<string, number> = {};
  header.forEach((col, i) => {
    colMap[col.trim().toLowerCase()] = i;
  });

  const titleIdx = colMap['title'];
  if (titleIdx === undefined) {
    throw new Error('CSV must contain a "title" column');
  }

  const idIdx = colMap['id'];
  const noteIdx = colMap['note'];
  const categoryIdx = colMap['category'];
  const dueDateIdx = colMap['duedate'];
  const priorityIdx = colMap['priority'];
  const isCompletedIdx = colMap['iscompleted'];
  const createdAtIdx = colMap['createdat'];

  let imported = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length === 0) continue;

    const id = (idIdx !== undefined ? cols[idIdx]?.trim() : '') || generateId();
    const title = cols[titleIdx]?.trim();
    if (!title) continue; // skip rows without title

    const note = noteIdx !== undefined ? cols[noteIdx]?.trim() || null : null;
    const categoryId = categoryIdx !== undefined ? cols[categoryIdx]?.trim() || null : null;
    const dueDate = dueDateIdx !== undefined ? cols[dueDateIdx]?.trim() || null : null;
    const priority =
      priorityIdx !== undefined
        ? (cols[priorityIdx]?.trim() as 'high' | 'medium' | 'low' | 'none') || 'none'
        : 'none';
    const isCompleted =
      isCompletedIdx !== undefined ? cols[isCompletedIdx]?.trim().toLowerCase() === 'true' : false;
    const createdAt =
      createdAtIdx !== undefined ? cols[createdAtIdx]?.trim() || new Date().toISOString() : new Date().toISOString();

    await db
      .insert(tasks)
      .values({
        id,
        title,
        note,
        categoryId,
        dueDate,
        priority: priority ?? 'none',
        isCompleted,
        createdAt,
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: tasks.id,
        set: {
          title,
          note,
          categoryId,
          dueDate,
          priority: priority ?? 'none',
          isCompleted,
          updatedAt: new Date().toISOString(),
        },
      });

    imported++;
  }

  return imported;
}

/**
 * Parse a single CSV line, respecting quoted fields.
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        // Check for escaped quote
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++; // skip next quote
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}

// ---------------------------------------------------------------------------
// File Operations (expo-file-system, expo-sharing, expo-document-picker)
// ---------------------------------------------------------------------------

/**
 * Write data to a temp file and open the system share sheet.
 */
export async function shareExportFile(data: string, filename: string): Promise<void> {
  const file = new File(Paths.cache, filename);
  file.write(data);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: filename.endsWith('.json') ? 'application/json' : 'text/csv',
      UTI: filename.endsWith('.json') ? 'public.json' : 'public.comma-separated-values-text',
    });
  }
}

/**
 * Open a document picker for the user to select a JSON or CSV file,
 * then read and return its contents as a string.
 */
export async function pickImportFile(): Promise<string> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/csv', 'text/comma-separated-values'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    throw new Error('File selection cancelled');
  }

  const file = new File(result.assets[0].uri);
  const content = await file.text();

  return content;
}
