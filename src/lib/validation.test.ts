import { describe, expect, it } from 'vitest';
import { isValidName } from './validation';

describe('isValidName', () => {
  it('accepts names with spaces, apostrophes, hyphens, and Arabic characters', () => {
    expect(isValidName('Mary Jane')).toBe(true);
    expect(isValidName("O'Neil-Smith")).toBe(true);
    expect(isValidName('نور علي')).toBe(true);
  });

  it('rejects empty, non-letter, and overlong names', () => {
    expect(isValidName('  ')).toBe(false);
    expect(isValidName('12345')).toBe(false);
    expect(isValidName('@@')).toBe(false);
    expect(isValidName('a'.repeat(121))).toBe(false);
  });
});
