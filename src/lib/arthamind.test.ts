import { describe, expect, it } from 'vitest';
import { ARTHAMIND_DEFAULT_URL, arthamindUrl } from './arthamind';

describe('arthamindUrl', () => {
  it('uses the public Arthamind landing page by default', () => {
    expect(arthamindUrl(undefined)).toBe(ARTHAMIND_DEFAULT_URL);
    expect(arthamindUrl('  ')).toBe(ARTHAMIND_DEFAULT_URL);
  });
  it('takes an https override and refuses anything else', () => {
    expect(arthamindUrl('https://arthamind.example')).toBe('https://arthamind.example');
    expect(arthamindUrl('javascript:alert(1)')).toBe(ARTHAMIND_DEFAULT_URL);
    expect(arthamindUrl('http://insecure.example')).toBe(ARTHAMIND_DEFAULT_URL);
  });
});
