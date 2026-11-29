import { describe, expect, it } from 'vitest';
import { parseHashRoute } from '@/shell/Router';

describe('Router', () => {
  it('parses known screen routes and /admin path', () => {
    expect(parseHashRoute('#/s02-register')).toBe('s02-register');
    expect(parseHashRoute('#/kitchen-sink')).toBe('kitchen-sink');
    expect(parseHashRoute('#/admin')).toBe('admin');
    expect(parseHashRoute('', '/admin')).toBe('admin');
  });

  it('defaults unknown or empty hashes to attract screen', () => {
    expect(parseHashRoute('')).toBe('s01-attract');
    expect(parseHashRoute('#/nonexistent')).toBe('s01-attract');
  });
});
