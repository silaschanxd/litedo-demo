/**
 * Format a date to ISO 8601 string (without timezone offset).
 * Used for storing dates in SQLite.
 */
export function toISOString(date: Date): string {
  return date.toISOString();
}

/**
 * Get the current timestamp as an ISO string.
 */
export function nowISO(): string {
  return new Date().toISOString();
}

/**
 * Format a date for display (e.g., "May 5, 2026").
 */
export function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format a date for display with time (e.g., "May 5, 2026 2:30 PM").
 */
export function formatDateTime(dateStr: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Check if a date string represents today.
 */
export function isToday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

/**
 * Check if a date string is in the past.
 */
export function isPast(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

/**
 * Get the start of day for a given date string.
 */
export function startOfDay(dateStr: string): string {
  const date = new Date(dateStr);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

/**
 * Get the end of day for a given date string.
 */
export function endOfDay(dateStr: string): string {
  const date = new Date(dateStr);
  date.setHours(23, 59, 59, 999);
  return date.toISOString();
}
