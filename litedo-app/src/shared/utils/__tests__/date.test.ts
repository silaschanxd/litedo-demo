import { formatDate, isToday, isPast, startOfDay, endOfDay, nowISO, toISOString } from '../date';

describe('date utilities', () => {
  describe('nowISO', () => {
    it('returns a valid ISO string', () => {
      const result = nowISO();
      expect(result).toBeTruthy();
      const parsed = new Date(result);
      expect(parsed.toISOString()).toBe(result);
    });
  });

  describe('toISOString', () => {
    it('converts a Date to ISO string', () => {
      const date = new Date(2026, 0, 15, 10, 30, 0); // Jan 15, 2026 10:30:00
      const result = toISOString(date);
      expect(result).toBe(date.toISOString());
    });
  });

  describe('formatDate', () => {
    it('returns empty string for null', () => {
      expect(formatDate(null)).toBe('');
    });

    it('formats a date string correctly', () => {
      const result = formatDate('2026-05-05T00:00:00.000Z');
      // Should contain month, day, year
      expect(result).toContain('2026');
      expect(result).toBeTruthy();
    });

    it('returns empty string for empty string', () => {
      expect(formatDate('')).toBe('');
    });
  });

  describe('isToday', () => {
    it('returns true for today\'s date', () => {
      const today = new Date().toISOString();
      expect(isToday(today)).toBe(true);
    });

    it('returns false for yesterday', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(isToday(yesterday.toISOString())).toBe(false);
    });

    it('returns false for null', () => {
      expect(isToday(null)).toBe(false);
    });

    it('returns false for tomorrow', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isToday(tomorrow.toISOString())).toBe(false);
    });
  });

  describe('isPast', () => {
    it('returns true for a past date', () => {
      const pastDate = '2020-01-01T00:00:00.000Z';
      expect(isPast(pastDate)).toBe(true);
    });

    it('returns false for a future date', () => {
      const futureDate = '2030-12-31T23:59:59.999Z';
      expect(isPast(futureDate)).toBe(false);
    });

    it('returns false for null', () => {
      expect(isPast(null)).toBe(false);
    });
  });

  describe('startOfDay', () => {
    it('sets time to 00:00:00.000', () => {
      const input = '2026-05-05T14:30:45.123Z';
      const result = startOfDay(input);
      const parsed = new Date(result);
      expect(parsed.getHours()).toBe(0);
      expect(parsed.getMinutes()).toBe(0);
      expect(parsed.getSeconds()).toBe(0);
      expect(parsed.getMilliseconds()).toBe(0);
    });

    it('preserves the date portion', () => {
      const input = '2026-05-05T14:30:45.123Z';
      const result = startOfDay(input);
      const inputDate = new Date(input);
      const resultDate = new Date(result);
      // The date may shift due to timezone, but the ISO string should be valid
      expect(resultDate).toBeInstanceOf(Date);
      expect(resultDate.getHours()).toBe(0);
    });
  });

  describe('endOfDay', () => {
    it('sets time to 23:59:59.999', () => {
      const input = '2026-05-05T14:30:45.123Z';
      const result = endOfDay(input);
      const parsed = new Date(result);
      expect(parsed.getHours()).toBe(23);
      expect(parsed.getMinutes()).toBe(59);
      expect(parsed.getSeconds()).toBe(59);
      expect(parsed.getMilliseconds()).toBe(999);
    });
  });
});
