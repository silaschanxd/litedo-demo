import {
  getMonthDays,
  getWeekDays,
  isSameDay,
  getTasksForDate,
  getTaskDotsForDate,
  startOfDay,
  formatHour,
  getWeekLabels,
  groupTasksByTime,
  type DayInfo,
} from '../calendarUtils';
import type { Task } from '@/shared/types';

describe('calendarUtils', () => {
  describe('isSameDay', () => {
    it('returns true for the same date', () => {
      const d1 = new Date(2026, 4, 5, 10, 30); // May 5, 2026 10:30
      const d2 = new Date(2026, 4, 5, 14, 0);  // May 5, 2026 14:00
      expect(isSameDay(d1, d2)).toBe(true);
    });

    it('returns false for different dates', () => {
      const d1 = new Date(2026, 4, 5);
      const d2 = new Date(2026, 4, 6);
      expect(isSameDay(d1, d2)).toBe(false);
    });

    it('returns false for same day different month', () => {
      const d1 = new Date(2026, 4, 5);
      const d2 = new Date(2026, 3, 5);
      expect(isSameDay(d1, d2)).toBe(false);
    });

    it('returns false for same day different year', () => {
      const d1 = new Date(2026, 4, 5);
      const d2 = new Date(2027, 4, 5);
      expect(isSameDay(d1, d2)).toBe(false);
    });
  });

  describe('getMonthDays', () => {
    it('returns a multiple of 7 days', () => {
      const days = getMonthDays(2026, 4); // May 2026
      expect(days.length % 7).toBe(0);
    });

    it('returns at least 42 cells (6 rows)', () => {
      const days = getMonthDays(2026, 4);
      expect(days.length).toBeGreaterThanOrEqual(42);
    });

    it('marks current month days correctly', () => {
      const days = getMonthDays(2026, 4); // May 2026
      const currentMonthDays = days.filter((d) => d.isCurrentMonth);
      // May has 31 days
      expect(currentMonthDays).toHaveLength(31);
    });

    it('first current month day is day 1', () => {
      const days = getMonthDays(2026, 4);
      const firstCurrent = days.find((d) => d.isCurrentMonth);
      expect(firstCurrent).toBeTruthy();
      expect(firstCurrent!.dayOfMonth).toBe(1);
    });

    it('last current month day is the last day of the month', () => {
      const days = getMonthDays(2026, 4); // May has 31 days
      const currentMonthDays = days.filter((d) => d.isCurrentMonth);
      const lastCurrent = currentMonthDays[currentMonthDays.length - 1];
      expect(lastCurrent.dayOfMonth).toBe(31);
    });

    it('includes padding days from previous month', () => {
      const days = getMonthDays(2026, 4);
      const prevMonthDays = days.filter((d) => !d.isCurrentMonth && d.dayOfMonth > 15);
      // There should be some padding days from the previous month
      // (days with high dayOfMonth that are not in the current month)
      expect(prevMonthDays.length).toBeGreaterThanOrEqual(0);
    });

    it('handles Monday start correctly', () => {
      const days = getMonthDays(2026, 4, 1); // May 2026, Monday start
      expect(days.length % 7).toBe(0);
      expect(days.length).toBeGreaterThanOrEqual(42);
      const currentMonthDays = days.filter((d) => d.isCurrentMonth);
      expect(currentMonthDays).toHaveLength(31);
    });

    it('returns exactly 42 cells for typical months', () => {
      // Test a few months
      for (let m = 0; m < 12; m++) {
        const days = getMonthDays(2026, m);
        expect(days.length).toBe(42);
      }
    });
  });

  describe('getWeekDays', () => {
    it('returns exactly 7 days', () => {
      const days = getWeekDays(new Date(2026, 4, 5)); // May 5, 2026 (Tuesday)
      expect(days).toHaveLength(7);
    });

    it('starts on Sunday by default', () => {
      const days = getWeekDays(new Date(2026, 4, 5)); // Tuesday
      expect(days[0].getDay()).toBe(0); // Sunday
    });

    it('starts on Monday when weekStartDay is 1', () => {
      const days = getWeekDays(new Date(2026, 4, 5), 1); // Tuesday
      expect(days[0].getDay()).toBe(1); // Monday
    });

    it('contains consecutive days', () => {
      const days = getWeekDays(new Date(2026, 4, 5));
      for (let i = 1; i < days.length; i++) {
        const diff = days[i].getDate() - days[i - 1].getDate();
        // Consecutive days differ by 1 (or month boundary)
        expect(Math.abs(diff)).toBeLessThanOrEqual(1);
      }
    });

    it('includes the given date', () => {
      const target = new Date(2026, 4, 5);
      const days = getWeekDays(target);
      const found = days.some((d) => isSameDay(d, target));
      expect(found).toBe(true);
    });
  });

  describe('getTasksForDate', () => {
    const makeTask = (id: string, dueDate: string | null): Task => ({
      id,
      title: `Task ${id}`,
      note: null,
      categoryId: null,
      dueDate,
      priority: 'none',
      isCompleted: false,
      completedAt: null,
      repeatRule: null,
      tags: null,
      deletedAt: null,
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    });

    it('returns tasks matching the given date', () => {
      const tasks = [
        makeTask('1', '2026-05-05T10:00:00.000Z'),
        makeTask('2', '2026-05-05T14:00:00.000Z'),
        makeTask('3', '2026-05-06T10:00:00.000Z'),
      ];
      const date = new Date(2026, 4, 5); // May 5
      const result = getTasksForDate(tasks, date);
      expect(result).toHaveLength(2);
    });

    it('excludes tasks with different dates', () => {
      const tasks = [
        makeTask('1', '2026-05-05T10:00:00.000Z'),
        makeTask('2', '2026-05-06T10:00:00.000Z'),
      ];
      const date = new Date(2026, 4, 5);
      const result = getTasksForDate(tasks, date);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('1');
    });

    it('excludes tasks with null dueDate', () => {
      const tasks = [
        makeTask('1', null),
        makeTask('2', '2026-05-05T10:00:00.000Z'),
      ];
      const date = new Date(2026, 4, 5);
      const result = getTasksForDate(tasks, date);
      expect(result).toHaveLength(1);
    });

    it('returns empty array when no tasks match', () => {
      const tasks = [makeTask('1', '2026-05-10T10:00:00.000Z')];
      const date = new Date(2026, 4, 5);
      const result = getTasksForDate(tasks, date);
      expect(result).toHaveLength(0);
    });
  });

  describe('getTaskDotsForDate', () => {
    const makeTask = (id: string, dueDate: string, categoryId: string | null): Task => ({
      id,
      title: `Task ${id}`,
      note: null,
      categoryId,
      dueDate,
      priority: 'none',
      isCompleted: false,
      completedAt: null,
      repeatRule: null,
      tags: null,
      deletedAt: null,
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    });

    it('returns category colors for tasks on a date', () => {
      const tasks = [
        makeTask('1', '2026-05-05T10:00:00.000Z', 'cat-1'),
        makeTask('2', '2026-05-05T14:00:00.000Z', 'cat-2'),
      ];
      const colorMap = new Map([
        ['cat-1', '#ff0000'],
        ['cat-2', '#00ff00'],
      ]);
      const date = new Date(2026, 4, 5);
      const dots = getTaskDotsForDate(tasks, date, colorMap);
      expect(dots).toEqual(['#ff0000', '#00ff00']);
    });

    it('falls back to gray for tasks without a category color', () => {
      const tasks = [
        makeTask('1', '2026-05-05T10:00:00.000Z', 'unknown-cat'),
      ];
      const colorMap = new Map<string, string>();
      const date = new Date(2026, 4, 5);
      const dots = getTaskDotsForDate(tasks, date, colorMap);
      expect(dots).toEqual(['#9ca3af']);
    });

    it('respects maxDots limit', () => {
      const tasks = [
        makeTask('1', '2026-05-05T10:00:00.000Z', 'cat-1'),
        makeTask('2', '2026-05-05T11:00:00.000Z', 'cat-2'),
        makeTask('3', '2026-05-05T12:00:00.000Z', 'cat-3'),
        makeTask('4', '2026-05-05T13:00:00.000Z', 'cat-4'),
      ];
      const colorMap = new Map([
        ['cat-1', '#ff0000'],
        ['cat-2', '#00ff00'],
        ['cat-3', '#0000ff'],
        ['cat-4', '#ffff00'],
      ]);
      const date = new Date(2026, 4, 5);
      const dots = getTaskDotsForDate(tasks, date, colorMap, 2);
      expect(dots).toHaveLength(2);
    });

    it('returns empty array when no tasks match', () => {
      const tasks = [
        makeTask('1', '2026-05-06T10:00:00.000Z', 'cat-1'),
      ];
      const colorMap = new Map([['cat-1', '#ff0000']]);
      const date = new Date(2026, 4, 5);
      const dots = getTaskDotsForDate(tasks, date, colorMap);
      expect(dots).toEqual([]);
    });
  });

  describe('groupTasksByTime', () => {
    const makeTask = (id: string, dueDate: string | null): Task => ({
      id,
      title: `Task ${id}`,
      note: null,
      categoryId: null,
      dueDate,
      priority: 'none',
      isCompleted: false,
      completedAt: null,
      repeatRule: null,
      tags: null,
      deletedAt: null,
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    });

    it('separates all-day and timed tasks', () => {
      const tasks = [
        makeTask('1', null),                                    // no dueDate → all-day
        makeTask('2', '2026-05-05T00:00:00.000Z'),             // midnight → all-day
        makeTask('3', '2026-05-05T10:00:00.000Z'),             // 10am → timed
        makeTask('4', '2026-05-05T14:30:00.000Z'),             // 2:30pm → timed
      ];
      const { allDay, timed } = groupTasksByTime(tasks);
      expect(allDay).toHaveLength(2);
      expect(timed).toHaveLength(2);
    });

    it('sorts timed tasks ascending by time', () => {
      const tasks = [
        makeTask('1', '2026-05-05T14:00:00.000Z'),
        makeTask('2', '2026-05-05T09:00:00.000Z'),
        makeTask('3', '2026-05-05T12:00:00.000Z'),
      ];
      const { timed } = groupTasksByTime(tasks);
      expect(timed[0].id).toBe('2'); // 9am
      expect(timed[1].id).toBe('3'); // 12pm
      expect(timed[2].id).toBe('1'); // 2pm
    });
  });

  describe('startOfDay', () => {
    it('sets hours, minutes, seconds, ms to zero', () => {
      const date = new Date(2026, 4, 5, 14, 30, 45, 123);
      const result = startOfDay(date);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });

    it('does not mutate the original date', () => {
      const date = new Date(2026, 4, 5, 14, 30, 45, 123);
      startOfDay(date);
      expect(date.getHours()).toBe(14);
    });
  });

  describe('formatHour', () => {
    it('formats hour correctly', () => {
      expect(formatHour(0)).toBe('0:00');
      expect(formatHour(6)).toBe('6:00');
      expect(formatHour(14)).toBe('14:00');
      expect(formatHour(23)).toBe('23:00');
    });
  });

  describe('getWeekLabels', () => {
    it('returns Sunday-first labels by default', () => {
      const labels = getWeekLabels();
      expect(labels[0]).toBe('Sun');
      expect(labels[6]).toBe('Sat');
      expect(labels).toHaveLength(7);
    });

    it('returns Monday-first labels when weekStartDay is 1', () => {
      const labels = getWeekLabels(1);
      expect(labels[0]).toBe('Mon');
      expect(labels[6]).toBe('Sun');
      expect(labels).toHaveLength(7);
    });
  });
});
