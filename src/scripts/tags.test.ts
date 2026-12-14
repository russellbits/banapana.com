import { describe, expect, it } from 'vitest';
import { normalizeTag } from './tags';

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
