/**
 * Slug derivation and collision helpers for courses, notes, and decks.
 *
 * Unlike profile slugs (which are permanent public URLs), content slugs track
 * the item's title/name and only append a numeric suffix (`-2`, `-3`, …) when
 * another item owned by the same user already holds that slug.
 */

export const MAX_SLUG_ATTEMPTS = 12;

/**
 * Fold a title or name into a URL-safe slug matching Postgres `slugify()`.
 * Falls back to `fallback` when the input has no ASCII alphanumeric characters
 * (e.g. punctuation-only or non-Latin titles).
 */
export function slugifyTitle(input: string, fallback = 'untitled'): string {
  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');

  return normalized.length > 0 ? normalized : fallback;
}

/**
 * Compute the slug candidate for retry `attempt` (0-indexed).
 *   0       -> `<base>`
 *   1..9    -> `<base>-2` .. `<base>-10`
 *   >= 10   -> `<base>-<8 hex chars>` (fallback if 10 sequential slots clash)
 */
export function candidateSlug(base: string, attempt: number): string {
  if (attempt <= 0) return base;
  if (attempt < 10) return `${base}-${attempt + 1}`;
  const suffix = crypto.randomUUID().replace(/-/g, '').slice(0, 8);
  return `${base}-${suffix}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * True when `currentSlug` already matches `desiredBase` (either exact or with a
 * numeric clash suffix `<desiredBase>-<n>`).
 */
export function slugMatchesBase(currentSlug: string, desiredBase: string): boolean {
  if (currentSlug === desiredBase) return true;
  return new RegExp(`^${escapeRegExp(desiredBase)}-\\d+$`).test(currentSlug);
}
