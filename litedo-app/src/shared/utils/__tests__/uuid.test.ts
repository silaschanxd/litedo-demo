import { generateId } from '../uuid';

describe('generateId', () => {
  it('returns a valid UUID v4 format', () => {
    const id = generateId();
    // UUID v4 format: 8-4-4-4-12 hex digits
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(id).toMatch(uuidRegex);
  });

  it('returns unique values on successive calls', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      ids.add(generateId());
    }
    expect(ids.size).toBe(100);
  });

  it('returns a string', () => {
    expect(typeof generateId()).toBe('string');
  });

  it('returns a string of length 36 (with dashes)', () => {
    expect(generateId()).toHaveLength(36);
  });
});
