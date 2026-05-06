import type { Task } from '@/shared/types';

/**
 * Options for generating an iCal RRULE string.
 */
export interface RRuleOptions {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval?: number;
  byDay?: string[]; // e.g., ['MO', 'WE', 'FR']
  count?: number;
  until?: string; // ISO date string
}

/**
 * Generates an iCal RRULE string from options.
 *
 * Examples:
 * - FREQ=DAILY
 * - FREQ=WEEKLY;BYDAY=MO,WE,FR
 * - FREQ=MONTHLY;BYMONTHDAY=15
 * - FREQ=YEARLY
 * - FREQ=DAILY;INTERVAL=2
 */
export function generateRRule(options: RRuleOptions): string {
  const parts: string[] = [];

  const freqMap: Record<string, string> = {
    daily: 'DAILY',
    weekly: 'WEEKLY',
    monthly: 'MONTHLY',
    yearly: 'YEARLY',
  };

  parts.push(`FREQ=${freqMap[options.frequency]}`);

  if (options.interval && options.interval > 1) {
    parts.push(`INTERVAL=${options.interval}`);
  }

  if (options.byDay && options.byDay.length > 0) {
    parts.push(`BYDAY=${options.byDay.join(',')}`);
  }

  if (options.count) {
    parts.push(`COUNT=${options.count}`);
  }

  if (options.until) {
    const untilDate = new Date(options.until);
    const formatted = untilDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    parts.push(`UNTIL=${formatted}`);
  }

  return parts.join(';');
}

/**
 * Parses an RRULE string back into an options object.
 */
export function parseRRule(rule: string): RRuleOptions {
  const parts = rule.split(';');
  const result: RRuleOptions = {
    frequency: 'daily',
  };

  const freqReverseMap: Record<string, RRuleOptions['frequency']> = {
    DAILY: 'daily',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
    YEARLY: 'yearly',
  };

  for (const part of parts) {
    const [key, value] = part.split('=');
    switch (key) {
      case 'FREQ':
        result.frequency = freqReverseMap[value] ?? 'daily';
        break;
      case 'INTERVAL':
        result.interval = parseInt(value, 10);
        break;
      case 'BYDAY':
        result.byDay = value.split(',');
        break;
      case 'COUNT':
        result.count = parseInt(value, 10);
        break;
      case 'UNTIL': {
        // Parse YYYYMMDDTHHMMSSZ format
        const match = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
        if (match) {
          const [, y, m, d, h, min, s] = match;
          result.until = `${y}-${m}-${d}T${h}:${min}:${s}Z`;
        }
        break;
      }
    }
  }

  return result;
}

/**
 * Day-of-week mapping for BYDAY values.
 */
const DAY_MAP: Record<string, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

/**
 * Reverse day-of-week mapping.
 */
const DAY_REVERSE_MAP: Record<number, string> = {
  0: 'SU',
  1: 'MO',
  2: 'TU',
  3: 'WE',
  4: 'TH',
  5: 'FR',
  6: 'SA',
};

/**
 * Calculates the next occurrence date given a due date and repeat rule.
 * Returns the next date as an ISO string, or null if no next occurrence.
 */
export function getNextOccurrence(dueDate: string, rule: string): string | null {
  const options = parseRRule(rule);
  const current = new Date(dueDate);
  const interval = options.interval ?? 1;

  switch (options.frequency) {
    case 'daily': {
      const next = new Date(current);
      next.setDate(next.getDate() + interval);
      return next.toISOString();
    }

    case 'weekly': {
      if (options.byDay && options.byDay.length > 0) {
        // Find the next matching day of the week
        const targetDays = options.byDay.map((d) => DAY_MAP[d]).sort((a, b) => a - b);
        const currentDay = current.getDay();

        // Look for the next day in the current week or the next interval week
        for (const targetDay of targetDays) {
          if (targetDay > currentDay) {
            const next = new Date(current);
            next.setDate(next.getDate() + (targetDay - currentDay));
            return next.toISOString();
          }
        }

        // Wrap to the next interval week, first matching day
        const next = new Date(current);
        const daysUntilNextWeek = 7 - currentDay + targetDays[0] + (interval - 1) * 7;
        next.setDate(next.getDate() + daysUntilNextWeek);
        return next.toISOString();
      }

      // No byDay: just advance by interval weeks
      const next = new Date(current);
      next.setDate(next.getDate() + 7 * interval);
      return next.toISOString();
    }

    case 'monthly': {
      const next = new Date(current);
      next.setMonth(next.getMonth() + interval);
      return next.toISOString();
    }

    case 'yearly': {
      const next = new Date(current);
      next.setFullYear(next.getFullYear() + interval);
      return next.toISOString();
    }

    default:
      return null;
  }
}

/**
 * Determines if a completed repeat task should generate a new occurrence.
 * Returns true if the task has a repeat rule and is completed.
 */
export function shouldGenerateNext(task: Task): boolean {
  if (!task.repeatRule) return false;
  if (!task.isCompleted) return false;

  // Check if the rule has a COUNT limit
  const options = parseRRule(task.repeatRule);
  if (options.count !== undefined) {
    // We would need to track how many occurrences have been generated.
    // For now, we rely on the caller to manage count externally.
    // A simple heuristic: if the task is completed and has a repeat rule, generate next.
  }

  return true;
}

/**
 * Creates a new task based on the repeat rule, advancing the due date.
 * Returns the new task data (without id/timestamps — caller should assign those).
 */
export function generateNextTask(task: Task): Omit<Task, 'id' | 'createdAt' | 'updatedAt'> | null {
  if (!task.repeatRule || !task.dueDate) return null;

  const nextDueDate = getNextOccurrence(task.dueDate, task.repeatRule);
  if (!nextDueDate) return null;

  return {
    title: task.title,
    note: task.note,
    categoryId: task.categoryId,
    dueDate: nextDueDate,
    priority: task.priority,
    isCompleted: false,
    completedAt: null,
    repeatRule: task.repeatRule,
    tags: task.tags,
    deletedAt: null,
  };
}
