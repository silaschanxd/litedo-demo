import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a new UUID v4 string.
 * Wrapper around the uuid library for consistent usage across the app.
 */
export function generateId(): string {
  return uuidv4();
}
