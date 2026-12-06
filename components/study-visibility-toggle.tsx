'use client';

import { useOptimistic, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { setCourseStudyActive } from '@/app/app/courses/actions';
import { setDeckStudyActive } from '@/app/app/decks/actions';

function EyeIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" x2="22" y1="2" y2="22" />
    </svg>
  );
}

type StudyVisibilityToggleProps = {
  kind: 'course' | 'deck';
  id: string;
  studyActive: boolean;
  variant?: 'icon' | 'pill';
  className?: string;
};

/**
 * 1-click toggle for whether a course or deck appears in the owner's active
 * study queue. Separate from public visibility on /@handle.
 */
export function StudyVisibilityToggle({
  kind,
  id,
  studyActive,
  variant = 'icon',
  className,
}: StudyVisibilityToggleProps) {
  const t = useTranslations('studyVisibility');
  const [active, setOptimisticActive] = useOptimistic(studyActive);
  const [isPending, startTransition] = useTransition();

  const label = active
    ? kind === 'course'
      ? t('hideCourse')
      : t('hideDeck')
    : kind === 'course'
      ? t('showCourse')
      : t('showDeck');

  const pillText = active ? t('activeLabel') : t('hiddenLabel');

  const handleToggle = () => {
    const next = !active;
    startTransition(async () => {
      setOptimisticActive(next);
      if (kind === 'course') {
        await setCourseStudyActive({ id, studyActive: next });
      } else {
        await setDeckStudyActive({ id, studyActive: next });
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        'duration-instant inline-flex min-h-11 shrink-0 items-center justify-center rounded-md border transition-colors ease-out disabled:opacity-50',
        variant === 'icon' ? 'min-w-11 px-2' : 'gap-2 px-3 text-ui-sm font-medium',
        active
          ? 'border-subtle bg-raised text-secondary hover:border-strong hover:text-primary'
          : 'border-subtle bg-inset text-tertiary hover:border-strong hover:text-primary',
        className
      )}
    >
      <EyeIcon active={active} />
      {variant === 'pill' ? <span>{pillText}</span> : null}
    </button>
  );
}
