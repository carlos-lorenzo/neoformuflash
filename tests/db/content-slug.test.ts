import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { candidateSlug, MAX_SLUG_ATTEMPTS, slugifyTitle, slugMatchesBase } from '../../lib/db/slug';
import { createTestUser, deleteTestUser, type TestUser } from '../fixtures/seed';

let owner: TestUser;

beforeAll(async () => {
  owner = await createTestUser('content-slug');
}, 30_000);

afterAll(async () => {
  await deleteTestUser(owner.id);
});

async function insertWithSlugRetry(
  table: 'notes' | 'decks' | 'courses',
  title: string,
  fallback: string
): Promise<{ id: string; slug: string }> {
  const base = slugifyTitle(title, fallback);
  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
    const slug = candidateSlug(base, attempt);
    const payload =
      table === 'courses'
        ? { owner_id: owner.id, slug, name: title, visibility: 'public' as const }
        : { owner_id: owner.id, slug, title, visibility: 'public' as const };

    const { data, error } = await owner.client
      .from(table)
      .insert(payload as never)
      .select('id, slug')
      .single();

    if (error) {
      if (error.code === '23505' && attempt < MAX_SLUG_ATTEMPTS - 1) continue;
      throw new Error(`${table} insert failed: ${error.message}`);
    }
    return data as { id: string; slug: string };
  }
  throw new Error('Exhausted slug attempts');
}

async function renameWithSlugRetry(
  table: 'notes' | 'decks' | 'courses',
  id: string,
  currentTitle: string,
  currentSlug: string,
  nextTitle: string,
  fallback: string
): Promise<string> {
  const desiredBase = slugifyTitle(nextTitle, fallback);
  const shouldRecompute =
    (currentTitle !== nextTitle && currentSlug !== desiredBase) ||
    !slugMatchesBase(currentSlug, desiredBase);

  if (!shouldRecompute) return currentSlug;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
    const nextSlug = candidateSlug(desiredBase, attempt);
    const patch =
      table === 'courses'
        ? { name: nextTitle, slug: nextSlug }
        : { title: nextTitle, slug: nextSlug };

    const { data, error } = await owner.client
      .from(table)
      .update(patch as never)
      .eq('id', id)
      .eq('owner_id', owner.id)
      .select('slug')
      .single();

    if (error) {
      if (error.code === '23505' && attempt < MAX_SLUG_ATTEMPTS - 1) continue;
      throw new Error(`${table} rename failed: ${error.message}`);
    }
    return (data as { slug: string }).slug;
  }
  throw new Error('Exhausted slug rename attempts');
}

describe('content slug creation, rename, and collision suffixes', () => {
  it('assigns clean slug on note create, appends -2/-3 on clash, and updates slug on rename', async () => {
    const n1 = await insertWithSlugRetry('notes', 'Untitled', 'untitled');
    expect(n1.slug).toBe('untitled');

    const n2 = await insertWithSlugRetry('notes', 'Untitled', 'untitled');
    expect(n2.slug).toBe('untitled-2');

    const n3 = await insertWithSlugRetry('notes', 'Untitled', 'untitled');
    expect(n3.slug).toBe('untitled-3');

    const renamed1 = await renameWithSlugRetry('notes', n1.id, 'Untitled', n1.slug, 'Maxwell Equations', 'untitled');
    expect(renamed1).toBe('maxwell-equations');

    const renamed2 = await renameWithSlugRetry('notes', n2.id, 'Untitled', n2.slug, 'Maxwell Equations', 'untitled');
    expect(renamed2).toBe('maxwell-equations-2');
  });

  it('assigns clean slug on deck create and updates slug on rename with clash suffix', async () => {
    const d1 = await insertWithSlugRetry('decks', 'Untitled deck', 'untitled-deck');
    expect(d1.slug).toBe('untitled-deck');

    const d2 = await insertWithSlugRetry('decks', 'Untitled deck', 'untitled-deck');
    expect(d2.slug).toBe('untitled-deck-2');

    const r1 = await renameWithSlugRetry('decks', d1.id, 'Untitled deck', d1.slug, 'Electromagnetism', 'untitled-deck');
    expect(r1).toBe('electromagnetism');

    const r2 = await renameWithSlugRetry('decks', d2.id, 'Untitled deck', d2.slug, 'Electromagnetism', 'untitled-deck');
    expect(r2).toBe('electromagnetism-2');
  });

  it('assigns clean slug on course create and updates slug on rename with clash suffix', async () => {
    const c1 = await insertWithSlugRetry('courses', 'Untitled course', 'untitled-course');
    expect(c1.slug).toBe('untitled-course');

    const r1 = await renameWithSlugRetry('courses', c1.id, 'Untitled course', c1.slug, 'Physics II', 'untitled-course');
    expect(r1).toBe('physics-ii');

    const c2 = await insertWithSlugRetry('courses', 'Physics II', 'untitled-course');
    expect(c2.slug).toBe('physics-ii-2');
  });
});
