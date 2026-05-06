import type { Task } from '@/shared/types';

export interface DayInfo {
  date: Date;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

/**
 * Check if two dates represent the same calendar day.
 */
export function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/**
 * Get an array of DayInfo objects for rendering a month grid.
 * Includes padding days from the previous and next months to fill
 * complete weeks. Always returns rows of 7 (42 cells for a 6-row grid).
 *
 * @param year  Full year (e.g. 2025)
 * @param month Zero-indexed month (0 = January)
 * @param weekStartDay 0 = Sunday, 1 = Monday
 */
export function getMonthDays(
  year: number,
  month: number,
  weekStartDay: 0 | 1 = 0,
): DayInfo[] {
  const today = new Date();
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);

  // Day of week for the first day (0=Sun, 1=Mon, ...)
  let startDow = firstOfMonth.getDay();
  if (weekStartDay === 1) {
    startDow = startDow === 0 ? 6 : startDow - 1;
  }

  const days: DayInfo[] = [];

  // Previous month padding
  for (let i = startDow - 1; i >= 0; i--) {
    const d = new Date(year, month, -i);
    days.push({
      date: d,
      dayOfMonth: d.getDate(),
      isCurrentMonth: false,
      isToday: isSameDay(d, today),
    });
  }

  // Current month
  for (let d = 1; d <= lastOfMonth.getDate(); d++) {
    const date = new Date(year, month, d);
    days.push({
      date,
      dayOfMonth: d,
      isCurrentMonth: true,
      isToday: isSameDay(date, today),
    });
  }

  // Next month padding — fill to a multiple of 7
  const remainder = days.length % 7;
  if (remainder !== 0) {
    const padding = 7 - remainder;
    for (let i = 1; i <= padding; i++) {
      const d = new Date(year, month + 1, i);
      days.push({
        date: d,
        dayOfMonth: d.getDate(),
        isCurrentMonth: false,
        isToday: isSameDay(d, today),
      });
    }
  }

  // Ensure at least 42 cells (6 rows) for a consistent grid height
  while (days.length < 42) {
    const last = days[days.length - 1].date;
    const d = new Date(last);
    d.setDate(d.getDate() + 1);
    days.push({
      date: d,
      dayOfMonth: d.getDate(),
      isCurrentMonth: false,
      isToday: isSameDay(d, today),
    });
  }

  return days;
}

/**
 * Get an array of 7 Date objects for the week containing the given date.
 *
 * @param date         Any date within the desired week
 * @param weekStartDay 0 = Sunday, 1 = Monday
 */
export function getWeekDays(date: Date, weekStartDay: 0 | 1 = 0): Date[] {
  const d = new Date(date);
  let dow = d.getDay();
  if (weekStartDay === 1) {
    dow = dow === 0 ? 6 : dow - 1;
  }

  const start = new Date(d);
  start.setDate(d.getDate() - dow);

  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    days.push(day);
  }
  return days;
}

/**
 * Filter tasks whose dueDate falls on the given calendar date.
 * Compares year/month/day only; ignores time component.
 */
export function getTasksForDate(tasks: Task[], date: Date): Task[] {
  return tasks.filter((task) => {
    if (!task.dueDate) return false;
    const taskDate = new Date(task.dueDate);
    return isSameDay(taskDate, date);
  });
}

/**
 * Get up to `maxDots` task dot colors for a given date.
 * Returns category-colored dots, falling back to priority colors.
 */
export function getTaskDotsForDate(
  tasks: Task[],
  date: Date,
  categoryColorMap: Map<string, string>,
  maxDots: number = 3,
): string[] {
  const dayTasks = getTasksForDate(tasks, date);
  const colors: string[] = [];
  for (const task of dayTasks) {
    if (colors.length >= maxDots) break;
    const catColor = task.categoryId
      ? categoryColorMap.get(task.categoryId)
      : undefined;
    colors.push(catColor ?? '#9ca3af');
  }
  return colors;
}

/**
 * Group tasks for a date into all-day (no time) and timed (with time) buckets.
 * Timed tasks are sorted ascending by time.
 */
export function groupTasksByTime(tasks: Task[]): {
  allDay: Task[];
  timed: Task[];
} {
  const allDay: Task[] = [];
  const timed: Task[] = [];

  for (const task of tasks) {
    if (!task.dueDate) {
      allDay.push(task);
      continue;
    }
    const d = new Date(task.dueDate);
    if (d.getHours() === 0 && d.getMinutes() === 0) {
      allDay.push(task);
    } else {
      timed.push(task);
    }
  }

  timed.sort((a, b) => {
    if (!a.dueDate || !b.dueDate) return 0;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  return { allDay, timed };
}

/**
 * Get the start of the day for a Date object (mutates a copy).
 */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Format hour as "6:00", "14:00" etc.
 */
export function formatHour(hour: number): string {
  return `${hour}:00`;
}

/**
 * Get week day labels based on start day preference.
 */
export function getWeekLabels(weekStartDay: 0 | 1 = 0): string[] {
  const sun = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const mon = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return weekStartDay === 0 ? sun : mon;
}
