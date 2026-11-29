import { describe, expect, it } from 'vitest';
import { COPY, sanitiseNickname, validateNickname } from '@/content/copy';

describe('Nickname sanitisation & validation', () => {
  it('trims and collapses whitespace', () => {
    expect(sanitiseNickname('  Aditi   K  ')).toBe('Aditi K');
  });

  it('rejects empty nicknames', () => {
    const res = validateNickname('   ');
    expect(res).toEqual({ valid: false, error: COPY.s02Register.errors.empty });
  });

  it('rejects nicknames over 12 characters', () => {
    const res = validateNickname('ABCDEFGHIJKLM');
    expect(res).toEqual({ valid: false, error: COPY.s02Register.errors.tooLong });
  });

  it('rejects invalid characters and HTML', () => {
    const res = validateNickname('<script>');
    expect(res).toEqual({ valid: false, error: COPY.s02Register.errors.invalidChars });
  });

  it('rejects reserved names', () => {
    const res = validateNickname('Algorithm');
    expect(res).toEqual({ valid: false, error: COPY.s02Register.errors.reserved });
  });

  it('rejects profanity including leetspeak', () => {
    const res = validateNickname('5h1t');
    expect(res).toEqual({ valid: false, error: COPY.s02Register.errors.profanity });
  });

  it('accepts valid arcade nicknames', () => {
    const res = validateNickname('  ADITI_07  ');
    expect(res).toEqual({ valid: true, value: 'ADITI_07' });
  });
});
