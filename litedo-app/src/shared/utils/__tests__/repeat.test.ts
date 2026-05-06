import {
  generateRRule,
  parseRRule,
  getNextOccurrence,
  shouldGenerateNext,
  generateNextTask,
  type RRuleOptions,
} from '../repeat';
import type { Task } from '@/shared/types';

describe('repeat utilities', () => {
  describe('generateRRule', () => {
    it('generates a daily RRULE', () => {
      const rule = generateRRule({ frequency: 'daily' });
      expect(rule).toBe('FREQ=DAILY');
    });

    it('generates a weekly RRULE with byDay', () => {
      const rule = generateRRule({ frequency: 'weekly', byDay: ['MO', 'WE', 'FR'] });
      expect(rule).toBe('FREQ=WEEKLY;BYDAY=MO,WE,FR');
    });

    it('generates a monthly RRULE', () => {
      const rule = generateRRule({ frequency: 'monthly' });
      expect(rule).toBe('FREQ=MONTHLY');
    });

    it('generates a yearly RRULE', () => {
      const rule = generateRRule({ frequency: 'yearly' });
      expect(rule).toBe('FREQ=YEARLY');
    });

    it('generates a daily RRULE with interval', () => {
      const rule = generateRRule({ frequency: 'daily', interval: 2 });
      expect(rule).toBe('FREQ=DAILY;INTERVAL=2');
    });

    it('generates a RRULE with count', () => {
      const rule = generateRRule({ frequency: 'daily', count: 10 });
      expect(rule).toBe('FREQ=DAILY;COUNT=10');
    });

    it('generates a RRULE with until date', () => {
      const rule = generateRRule({
        frequency: 'daily',
        until: '2026-12-31T23:59:59Z',
      });
      expect(rule).toContain('FREQ=DAILY');
      expect(rule).toContain('UNTIL=');
    });

    it('does not include INTERVAL=1 (default)', () => {
      const rule = generateRRule({ frequency: 'daily', interval: 1 });
      expect(rule).not.toContain('INTERVAL');
    });
  });

  describe('parseRRule', () => {
    it('parses a simple daily rule', () => {
      const result = parseRRule('FREQ=DAILY');
      expect(result.frequency).toBe('daily');
    });

    it('parses weekly with byDay', () => {
      const result = parseRRule('FREQ=WEEKLY;BYDAY=MO,WE,FR');
      expect(result.frequency).toBe('weekly');
      expect(result.byDay).toEqual(['MO', 'WE', 'FR']);
    });

    it('parses monthly rule', () => {
      const result = parseRRule('FREQ=MONTHLY');
      expect(result.frequency).toBe('monthly');
    });

    it('parses yearly rule', () => {
      const result = parseRRule('FREQ=YEARLY');
      expect(result.frequency).toBe('yearly');
    });

    it('parses daily with interval', () => {
      const result = parseRRule('FREQ=DAILY;INTERVAL=3');
      expect(result.frequency).toBe('daily');
      expect(result.interval).toBe(3);
    });

    it('parses count', () => {
      const result = parseRRule('FREQ=DAILY;COUNT=10');
      expect(result.count).toBe(10);
    });

    it('parses until date', () => {
      const result = parseRRule('FREQ=DAILY;UNTIL=20261231T235959Z');
      expect(result.until).toBeTruthy();
      expect(result.until).toContain('2026');
    });

    it('roundtrips generateRRule -> parseRRule for daily', () => {
      const options: RRuleOptions = { frequency: 'daily', interval: 2 };
      const rule = generateRRule(options);
      const parsed = parseRRule(rule);
      expect(parsed.frequency).toBe('daily');
      expect(parsed.interval).toBe(2);
    });

    it('roundtrips generateRRule -> parseRRule for weekly with byDay', () => {
      const options: RRuleOptions = {
        frequency: 'weekly',
        byDay: ['TU', 'TH'],
      };
      const rule = generateRRule(options);
      const parsed = parseRRule(rule);
      expect(parsed.frequency).toBe('weekly');
      expect(parsed.byDay).toEqual(['TU', 'TH']);
    });
  });

  describe('getNextOccurrence', () => {
    it('calculates next daily occurrence', () => {
      const current = '2026-05-05T10:00:00.000Z';
      const next = getNextOccurrence(current, 'FREQ=DAILY');
      expect(next).toBeTruthy();
      const nextDate = new Date(next!);
      const currentDate = new Date(current);
      // Should be 1 day later
      const diffMs = nextDate.getTime() - currentDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      expect(diffDays).toBeCloseTo(1, 0);
    });

    it('calculates next daily occurrence with interval 2', () => {
      const current = '2026-05-05T10:00:00.000Z';
      const next = getNextOccurrence(current, 'FREQ=DAILY;INTERVAL=2');
      expect(next).toBeTruthy();
      const nextDate = new Date(next!);
      const currentDate = new Date(current);
      const diffMs = nextDate.getTime() - currentDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      expect(diffDays).toBeCloseTo(2, 0);
    });

    it('calculates next weekly occurrence (no byDay)', () => {
      const current = '2026-05-05T10:00:00.000Z'; // a Tuesday
      const next = getNextOccurrence(current, 'FREQ=WEEKLY');
      expect(next).toBeTruthy();
      const nextDate = new Date(next!);
      const currentDate = new Date(current);
      const diffMs = nextDate.getTime() - currentDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      expect(diffDays).toBeCloseTo(7, 0);
    });

    it('calculates next weekly occurrence with byDay', () => {
      // May 5, 2026 is a Tuesday (day 2)
      const current = '2026-05-05T10:00:00.000Z';
      const next = getNextOccurrence(current, 'FREQ=WEEKLY;BYDAY=TH');
      expect(next).toBeTruthy();
      const nextDate = new Date(next!);
      // Thursday (day 4) should be 2 days after Tuesday
      expect(nextDate.getUTCDay()).toBe(4); // Thursday
    });

    it('calculates next monthly occurrence', () => {
      const current = '2026-05-05T10:00:00.000Z';
      const next = getNextOccurrence(current, 'FREQ=MONTHLY');
      expect(next).toBeTruthy();
      const nextDate = new Date(next!);
      expect(nextDate.getUTCMonth()).toBe(5); // June (0-indexed)
      expect(nextDate.getUTCDate()).toBe(5);
    });

    it('calculates next yearly occurrence', () => {
      const current = '2026-05-05T10:00:00.000Z';
      const next = getNextOccurrence(current, 'FREQ=YEARLY');
      expect(next).toBeTruthy();
      const nextDate = new Date(next!);
      expect(nextDate.getUTCFullYear()).toBe(2027);
      expect(nextDate.getUTCMonth()).toBe(4); // May
      expect(nextDate.getUTCDate()).toBe(5);
    });
  });

  describe('shouldGenerateNext', () => {
    const baseTask: Task = {
      id: 'test-id',
      title: 'Test Task',
      note: null,
      categoryId: null,
      dueDate: '2026-05-05T10:00:00.000Z',
      priority: 'none',
      isCompleted: false,
      completedAt: null,
      repeatRule: null,
      tags: null,
      deletedAt: null,
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    };

    it('returns false when no repeat rule', () => {
      expect(shouldGenerateNext(baseTask)).toBe(false);
    });

    it('returns false when task is not completed', () => {
      const task = { ...baseTask, repeatRule: 'FREQ=DAILY', isCompleted: false };
      expect(shouldGenerateNext(task)).toBe(false);
    });

    it('returns true for completed repeat task', () => {
      const task = {
        ...baseTask,
        repeatRule: 'FREQ=DAILY',
        isCompleted: true,
        completedAt: '2026-05-05T10:00:00.000Z',
      };
      expect(shouldGenerateNext(task)).toBe(true);
    });

    it('returns false for completed non-repeat task', () => {
      const task = {
        ...baseTask,
        isCompleted: true,
        completedAt: '2026-05-05T10:00:00.000Z',
      };
      expect(shouldGenerateNext(task)).toBe(false);
    });
  });

  describe('generateNextTask', () => {
    const baseTask: Task = {
      id: 'test-id',
      title: 'Recurring Task',
      note: 'Some note',
      categoryId: 'cat-1',
      dueDate: '2026-05-05T10:00:00.000Z',
      priority: 'high',
      isCompleted: true,
      completedAt: '2026-05-05T10:00:00.000Z',
      repeatRule: 'FREQ=DAILY',
      tags: '["tag1"]',
      deletedAt: null,
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-05T10:00:00.000Z',
    };

    it('returns null when no repeat rule', () => {
      const task = { ...baseTask, repeatRule: null };
      expect(generateNextTask(task)).toBeNull();
    });

    it('returns null when no due date', () => {
      const task = { ...baseTask, dueDate: null };
      expect(generateNextTask(task)).toBeNull();
    });

    it('advances due date for daily repeat', () => {
      const result = generateNextTask(baseTask);
      expect(result).toBeTruthy();
      expect(result!.dueDate).toBeTruthy();

      const nextDate = new Date(result!.dueDate!);
      const currentDate = new Date(baseTask.dueDate!);
      const diffMs = nextDate.getTime() - currentDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      expect(diffDays).toBeCloseTo(1, 0);
    });

    it('preserves task fields', () => {
      const result = generateNextTask(baseTask);
      expect(result).toBeTruthy();
      expect(result!.title).toBe(baseTask.title);
      expect(result!.note).toBe(baseTask.note);
      expect(result!.categoryId).toBe(baseTask.categoryId);
      expect(result!.priority).toBe(baseTask.priority);
      expect(result!.repeatRule).toBe(baseTask.repeatRule);
      expect(result!.tags).toBe(baseTask.tags);
    });

    it('sets isCompleted to false for next occurrence', () => {
      const result = generateNextTask(baseTask);
      expect(result!.isCompleted).toBe(false);
    });

    it('sets completedAt to null for next occurrence', () => {
      const result = generateNextTask(baseTask);
      expect(result!.completedAt).toBeNull();
    });

    it('sets deletedAt to null for next occurrence', () => {
      const result = generateNextTask(baseTask);
      expect(result!.deletedAt).toBeNull();
    });

    it('does not include id, createdAt, or updatedAt', () => {
      const result = generateNextTask(baseTask);
      expect(result).toBeTruthy();
      // The returned type omits these fields
      expect((result as Record<string, unknown>).id).toBeUndefined();
      expect((result as Record<string, unknown>).createdAt).toBeUndefined();
      expect((result as Record<string, unknown>).updatedAt).toBeUndefined();
    });
  });
});
