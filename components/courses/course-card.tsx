// Server Component: a course card for the dashboard. Name, code, due pill, a
// subscribed tag, and a 1-click study visibility toggle for owned courses.

import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { cn } from '@/lib/cn';
import type { CourseSummary } from '@/lib/db/courses';
import { StudyVisibilityToggle } from '@/components/study-visibility-toggle';

export async function CourseCard({
  course,
  dueCount,
  isSubscribed = false,
}: {
  course: CourseSummary;
  dueCount: number;
  isSubscribed?: boolean;
}) {
  const tc = await getTranslations('courses');

  return (
    <div
      className={cn(
        'group flex items-start justify-between gap-2 rounded-lg border border-subtle p-3 transition-colors duration-instant ease-out hover:border-accent',
        course.studyActive ? 'bg-raised hover:bg-inset' : 'bg-inset'
      )}
    >
      <Link href={`/app/courses/${course.id}`} className="min-w-0 flex-1 py-1">
        <h3
          className={cn(
            'truncate text-ui-base font-semibold group-hover:text-accent',
            course.studyActive ? 'text-primary' : 'text-secondary'
          )}
        >
          {course.name}
        </h3>
        {course.code ? (
          <p className="mt-1 truncate text-ui-sm text-tertiary">{course.code}</p>
        ) : null}
        {isSubscribed ? (
          <span className="mt-2 inline-flex rounded-sm bg-inset px-2 py-1 text-ui-xs font-medium text-secondary">
            {tc('list.subscribed')}
          </span>
        ) : null}
      </Link>
      <div className="flex shrink-0 items-center gap-2">
        {course.studyActive && dueCount > 0 ? (
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-2 text-ui-xs font-medium text-on-accent">
            {dueCount}
          </span>
        ) : null}
        {!isSubscribed ? (
          <StudyVisibilityToggle
            kind="course"
            id={course.id}
            studyActive={course.studyActive}
            variant="icon"
          />
        ) : null}
      </div>
    </div>
  );
}
