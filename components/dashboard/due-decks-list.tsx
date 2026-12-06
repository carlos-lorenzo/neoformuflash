// Server Component: decks with outstanding cards, grouped by course.
// Each course group is collapsed by default — clicking its header expands it
// to show every deck, each linked straight into its review session.
// Course-less decks live under an "ungrouped" section (always expanded).

import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Route } from 'next';
import type { DeckSummary } from '@/lib/db/decks';
import { StudyVisibilityToggle } from '@/components/study-visibility-toggle';

type DueDecksListProps = {
  decks: DeckSummary[];
  /** Decks hidden from active studying (either deck-level or parent course-level). */
  hiddenDecks?: DeckSummary[];
  /** courseId → course name, for decks that sit inside a course the user sees. */
  courseNameById: Record<string, string>;
  /** courseId → whether the parent course is active for studying. */
  courseStudyActiveById?: Record<string, boolean>;
};

function deckHref(deck: DeckSummary): Route {
  // Course-scoped decks keep their review URL; course-less decks use the
  // universal study route so every deck is studyable.
  return deck.courseId
    ? (`/app/courses/${deck.courseId}/review/${deck.id}` as Route)
    : (`/app/decks/${deck.id}/study` as Route);
}

async function DeckRow({
  deck,
  courseName,
  showToggle = true,
  parentCourseHidden = false,
}: {
  deck: DeckSummary;
  courseName?: string;
  showToggle?: boolean;
  parentCourseHidden?: boolean;
}) {
  const t = await getTranslations('dashboard');
  const ts = await getTranslations('studyVisibility');
  return (
    <div className="flex items-center gap-2">
      <Link
        href={deckHref(deck)}
        className="duration-instant group flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md border border-subtle bg-raised px-3 transition-colors ease-out hover:border-accent hover:bg-inset"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-ui-sm font-medium text-primary group-hover:text-accent">
            {deck.title}
          </p>
          {parentCourseHidden && courseName ? (
            <p className="truncate text-ui-xs text-tertiary">
              {ts('courseHiddenHint', { course: courseName })}
            </p>
          ) : null}
        </div>

        {/* The counts as tiny pills; the words go in the accessible name
            so a screen reader still hears "3 due, 2 new". */}
        <span className="sr-only">
          {courseName ? `${courseName}. ` : ''}
          {deck.dueCount > 0 ? t('dueCount', { count: deck.dueCount }) : ''}
          {deck.dueCount > 0 && deck.newCount > 0 ? '. ' : ''}
          {deck.newCount > 0 ? t('newCount', { count: deck.newCount }) : ''}
        </span>
        {deck.dueCount > 0 ? (
          <span
            aria-hidden="true"
            className="flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-2 text-ui-xs font-medium text-on-accent"
          >
            {deck.dueCount}
          </span>
        ) : null}
        {deck.newCount > 0 ? (
          <span
            aria-hidden="true"
            className="flex h-6 items-center justify-center rounded-full bg-inset px-2 text-ui-xs font-medium text-secondary"
          >
            {deck.newCount}
          </span>
        ) : null}
      </Link>
      {showToggle ? (
        parentCourseHidden && deck.courseId ? (
          <StudyVisibilityToggle kind="course" id={deck.courseId} studyActive={false} variant="icon" />
        ) : (
          <StudyVisibilityToggle kind="deck" id={deck.id} studyActive={deck.studyActive} variant="icon" />
        )
      ) : null}
    </div>
  );
}

export async function DueDecksList({
  decks,
  hiddenDecks = [],
  courseNameById,
  courseStudyActiveById = {},
}: DueDecksListProps) {
  const t = await getTranslations('dashboard');
  const ts = await getTranslations('studyVisibility');

  const byCourse = new Map<string | null, DeckSummary[]>();
  for (const deck of decks) {
    const key = deck.courseId ?? null;
    const list = byCourse.get(key) ?? [];
    list.push(deck);
    byCourse.set(key, list);
  }

  const courseGroups = [...byCourse.entries()].filter(([key]) => key !== null);
  const ungrouped = byCourse.get(null) ?? [];

  return (
    <div className="flex flex-col gap-4">
      {courseGroups.map(([courseId, group]) => {
        const courseName = courseNameById[courseId as string] ?? t('ungrouped');
        const totalDue = group.reduce((n, d) => n + d.dueCount, 0);
        return (
          // No `open`: collapsed by default, no JS needed to toggle.
          <details
            key={courseId}
            className="rounded-md border border-subtle bg-raised px-3 py-2"
          >
            <summary className="flex cursor-pointer items-center gap-2 py-1">
              <span aria-hidden="true" className="text-ui-xs text-tertiary">›</span>
              <span className="min-w-0 flex-1 truncate text-ui-sm font-semibold text-primary">
                {courseName}
              </span>
              {totalDue > 0 ? (
                <span
                  aria-hidden="true"
                  className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-accent px-2 text-ui-xs font-medium text-on-accent"
                >
                  {totalDue}
                </span>
              ) : null}
              <span className="sr-only">
                {totalDue > 0 ? t('dueCount', { count: totalDue }) : ''}
              </span>
            </summary>
            <ul className="flex flex-col gap-2 pt-2">
              {group.map((deck) => (
                <li key={deck.id}>
                  <DeckRow deck={deck} courseName={courseName} />
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-2 py-2">
              <StudyVisibilityToggle
                kind="course"
                id={courseId as string}
                studyActive={true}
                variant="pill"
              />
              <Link
                href={`/app/courses/${courseId}`}
                className="inline-flex min-h-11 shrink-0 items-center px-2 text-ui-xs text-tertiary hover:text-primary"
              >
                {t('seeAll')}
              </Link>
            </div>
          </details>
        );
      })}
      {ungrouped.length > 0 ? (
        <section aria-label={t('ungrouped')}>
          {courseGroups.length > 0 ? (
            <h3 className="mb-1 text-ui-sm font-semibold text-secondary">{t('ungrouped')}</h3>
          ) : null}
          <ul className="flex flex-col gap-2">
            {ungrouped.map((deck) => (
              <li key={deck.id}>
                <DeckRow deck={deck} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {hiddenDecks.length > 0 ? (
        <details className="rounded-md border border-subtle bg-inset px-3 py-2">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-ui-sm font-medium text-secondary hover:text-primary">
            <span>{ts('hiddenDecksSummary', { count: hiddenDecks.length })}</span>
            <span aria-hidden="true" className="text-ui-xs text-tertiary">›</span>
          </summary>
          <ul className="flex flex-col gap-2 pt-2 pb-1">
            {hiddenDecks.map((deck) => {
              const courseName = deck.courseId ? courseNameById[deck.courseId] : undefined;
              const parentCourseHidden = Boolean(
                deck.courseId && courseStudyActiveById[deck.courseId] === false && deck.studyActive
              );
              return (
                <li key={deck.id}>
                  <DeckRow
                    deck={deck}
                    courseName={courseName}
                    parentCourseHidden={parentCourseHidden}
                  />
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
