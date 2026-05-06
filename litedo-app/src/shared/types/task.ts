/**
 * Priority levels for tasks.
 */
export type Priority = 'high' | 'medium' | 'low' | 'none';

/**
 * Represents a task in the application.
 */
export interface Task {
  id: string;
  title: string;
  note: string | null;
  categoryId: string | null;
  dueDate: string | null;
  priority: Priority;
  isCompleted: boolean;
  completedAt: string | null;
  repeatRule: string | null;
  tags: string | null; // JSON array string
  deletedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/**
 * Represents a sub-task (checklist item) within a task.
 */
export interface SubTask {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  sortOrder: number;
}

/**
 * Input type for creating a new task.
 */
export interface CreateTaskInput {
  title: string;
  note?: string;
  categoryId?: string;
  dueDate?: string;
  priority?: Priority;
  repeatRule?: string;
  tags?: string[];
}

/**
 * Input type for updating an existing task.
 */
export interface UpdateTaskInput {
  title?: string;
  note?: string;
  categoryId?: string | null;
  dueDate?: string | null;
  priority?: Priority;
  isCompleted?: boolean;
  repeatRule?: string | null;
  tags?: string[] | null;
}

/**
 * Represents an alarm/reminder attached to a task.
 */
export interface Alarm {
  id: string;
  taskId: string;
  triggerAt: string; // ISO datetime
  label: string | null;
}

/**
 * Input type for creating a new sub-task.
 */
export interface CreateSubTaskInput {
  title: string;
  sortOrder?: number;
}

/**
 * Represents a soft-deleted task (deletedAt is required).
 */
export interface DeletedTask extends Task {
  deletedAt: string; // required (not null)
}
