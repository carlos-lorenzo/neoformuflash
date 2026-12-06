import { getTranslations } from 'next-intl/server';
import { NoteDocView } from '@/components/note/note-doc-view';
import { DEMO_SHOWCASE_CARDS, DEMO_SHOWCASE_NOTE } from '@/components/landing/demo-note';

/**
 * Server Component: side-by-side showcase of a real NoteDoc rendered through
 * NoteDocView + KaTeX paired with derived FSRS flashcards.
 */
export async function NoteShowcase() {
  const t = await getTranslations('landing');

  return (
    <div className="grid items-stretch gap-6 laptop:grid-cols-2">
      {/* Left: Structured note surface */}
      <div className="flex min-w-0 flex-col justify-between rounded-lg border border-subtle bg-raised">
        <div className="flex items-center justify-between gap-3 border-b border-subtle px-4 py-3">
          <div className="flex min-w-0 items-center gap-2 text-ui-xs text-tertiary">
            <span className="truncate font-mono">{t('showcase.noteBreadcrumb')}</span>
          </div>
          <span className="shrink-0 font-mono text-ui-xs text-success">
            {t('showcase.savedBadge')}
          </span>
        </div>

        <div className="min-w-0 flex-1 overflow-x-auto px-4 py-6 tablet:px-6">
          <NoteDocView doc={DEMO_SHOWCASE_NOTE} />
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-subtle bg-inset px-4 py-3 text-ui-xs text-tertiary">
          <span className="font-mono">{t('showcase.hintInline')}</span>
          <span className="font-mono">{t('showcase.hintDisplay')}</span>
          <span className="font-mono">{t('showcase.hintSlash')}</span>
        </div>
      </div>

      {/* Right: Derived flashcards & FSRS intervals */}
      <div className="flex min-w-0 flex-col justify-between gap-4 rounded-lg border border-subtle bg-inset p-4 tablet:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-ui-xs font-medium uppercase tracking-eyebrow text-tertiary">
            {t('showcase.cardsEyebrow')}
          </p>
          <span className="font-mono text-ui-xs tabular-nums text-tertiary">
            {t('showcase.cardsSchedule')}
          </span>
        </div>

        <ul className="flex flex-1 flex-col gap-3">
          {DEMO_SHOWCASE_CARDS.map((item) => (
            <li
              key={item.prompt}
              className="flex min-w-0 flex-col gap-2 rounded-md border border-subtle bg-raised p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 flex-1 text-ui-sm font-medium text-primary">
                  {item.prompt}
                </p>
                <span className="shrink-0 rounded-sm bg-inset px-2 py-1 font-mono text-ui-xs tabular-nums text-accent">
                  {item.interval}
                </span>
              </div>
              <div className="min-w-0 overflow-x-auto border-t border-subtle pt-2">
                <NoteDocView doc={item.answer} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
