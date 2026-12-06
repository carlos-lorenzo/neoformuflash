import { describe, expect, it } from 'vitest';
import { candidateSlug, slugMatchesBase, slugifyTitle } from './slug';

describe('slugifyTitle', () => {
  it('folds accented Latin characters and punctuation to a clean slug', () => {
    expect(slugifyTitle('José Martínez-Peña')).toBe('jose-martinez-pena');
    expect(slugifyTitle('Cálculo II: Derivadas!')).toBe('calculo-ii-derivadas');
    expect(slugifyTitle('  Padded   Title  ')).toBe('padded-title');
  });

  it('falls back when input yields no ASCII alphanumeric characters', () => {
    expect(slugifyTitle('')).toBe('untitled');
    expect(slugifyTitle('!!!', 'untitled-deck')).toBe('untitled-deck');
    expect(slugifyTitle('数学物理', 'untitled-course')).toBe('untitled-course');
  });

  it('caps slug length at 80 characters without trailing dashes', () => {
    const long = 'a'.repeat(79) + ' bbbbb';
    const slug = slugifyTitle(long);
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('candidateSlug', () => {
  it('returns the bare base on attempt 0', () => {
    expect(candidateSlug('calculus-ii', 0)).toBe('calculus-ii');
  });

  it('appends -2 through -10 on attempts 1..9', () => {
    expect(candidateSlug('calculus-ii', 1)).toBe('calculus-ii-2');
    expect(candidateSlug('calculus-ii', 2)).toBe('calculus-ii-3');
    expect(candidateSlug('calculus-ii', 9)).toBe('calculus-ii-10');
  });

  it('appends an 8-char hex fallback on attempt >= 10', () => {
    const candidate = candidateSlug('calculus-ii', 10);
    expect(candidate).toMatch(/^calculus-ii-[0-9a-f]{8}$/);
  });
});

describe('slugMatchesBase', () => {
  it('matches exact base and numeric collision suffixes', () => {
    expect(slugMatchesBase('linear-algebra', 'linear-algebra')).toBe(true);
    expect(slugMatchesBase('linear-algebra-2', 'linear-algebra')).toBe(true);
    expect(slugMatchesBase('linear-algebra-12', 'linear-algebra')).toBe(true);
  });

  it('does not match unrelated or random-hex untitled slugs', () => {
    expect(slugMatchesBase('untitled-a1b2c3d4', 'linear-algebra')).toBe(false);
    expect(slugMatchesBase('untitled-a1b2c3d4', 'untitled')).toBe(false);
    expect(slugMatchesBase('linear-algebra-part-2', 'linear-algebra')).toBe(false);
  });
});
