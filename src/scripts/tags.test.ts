import { describe, expect, it } from 'vitest';
import { normalizeTag, normalizeTags } from './tags';

describe('normalizeTag', () => {
  it('lowercases', () => expect(normalizeTag('AI')).toBe('ai'));
  it('snake_cases spaces', () => expect(normalizeTag('cognitive sovereignty')).toBe('cognitive_sovereignty'));
  it('keeps existing snake_case', () => expect(normalizeTag('web_development')).toBe('web_development'));
  it('collapses punctuation runs', () => expect(normalizeTag('C++ & Rust')).toBe('c_rust'));
  it('trims surrounding whitespace and separators', () => expect(normalizeTag('  Mixed  Case ')).toBe('mixed_case'));
  it('collides case-variants to one value', () => expect(normalizeTag('AI')).toBe(normalizeTag('ai')));
  it('returns empty string for empty input', () => expect(normalizeTag('')).toBe(''));
  it('folds diacritics instead of dropping letters', () => expect(normalizeTag('montañez')).toBe('montanez'));
});

describe('normalizeTags', () => {
  it('collapses values that normalize to the same string', () =>
    expect(normalizeTags(['AI', 'ai'])).toEqual(['ai']));
  it('collapses separator variants', () =>
    expect(normalizeTags(['web development', 'web-development'])).toEqual(['web_development']));
  it('drops values that normalize to nothing', () =>
    expect(normalizeTags(['!!!', 'ai'])).toEqual(['ai']));
  it('preserves first-seen order', () =>
    expect(normalizeTags(['b', 'a', 'b'])).toEqual(['b', 'a']));
});
