import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CtaLink } from '@/components/landing/cta-link';
import { DemoSession } from '@/components/landing/demo-session';
import { LandingFooter } from '@/components/landing/landing-footer';
import { LandingHeader } from '@/components/landing/landing-header';
import { NoteShowcase } from '@/components/landing/note-showcase';

/*
 * Server Component: the public marketing surface.
 *
 * Strictly obeys specs/design-system.md:
 *   - Breakpoints: tablet: (768px), laptop: (1024px), desktop: (1440px)
 *   - Tokens only, 4px spacing grid, 1px hairline separation, 0 gradients
 *   - Exactly one visible <h1> on "/"
 */

export const metadata: Metadata = {
  title: 'FormuFlash — Structured notes & spaced repetition for STEM',
  description: 'Structured notes and spaced-repetition flashcards, for STEM degrees.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'FormuFlash',
    title: 'FormuFlash — Structured notes & spaced repetition for STEM',
    description: 'Write the derivation once. Review it until it sticks.',
  },
};

export default async function LandingPage() {
  const t = await getTranslations('landing');

  const specs = [
    { label: t('specs.mathLabel'), value: t('specs.mathValue') },
    { label: t('specs.srsLabel'), value: t('specs.srsValue') },
    { label: t('specs.aiLabel'), value: t('specs.aiValue') },
  ];

  const capabilities = [
    {
      eyebrow: t('features.editorEyebrow'),
      title: t('features.editorTitle'),
      body: t('features.editorBody'),
    },
    {
      eyebrow: t('features.reviewEyebrow'),
      title: t('features.reviewTitle'),
      body: t('features.reviewBody'),
    },
    {
      eyebrow: t('features.coursesEyebrow'),
      title: t('features.coursesTitle'),
      body: t('features.coursesBody'),
    },
    {
      eyebrow: t('features.aiEyebrow'),
      title: t('features.aiTitle'),
      body: t('features.aiBody'),
    },
  ];

  const steps = [
    { title: t('loop.writeTitle'), body: t('loop.writeBody') },
    { title: t('loop.turnTitle'), body: t('loop.turnBody') },
    { title: t('loop.keepTitle'), body: t('loop.keepBody') },
  ];

  return (
    <>
      <LandingHeader />
      <main>
        {/* Hero: the promise on the left, the interactive review stage on the right. */}
        <section className="mx-auto w-full max-w-deck px-4 tablet:px-6">
          <div className="grid items-start gap-8 py-12 laptop:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] laptop:items-center laptop:gap-12 laptop:py-16 desktop:py-24">
            <div className="flex flex-col gap-4">
              <p className="font-mono text-ui-xs font-medium uppercase tracking-eyebrow text-tertiary">
                {t('heroEyebrow')}
              </p>

              <h1 className="font-serif text-read-h1 font-semibold text-balance text-primary">
                {t('lede')}
              </h1>

              <p className="max-w-measure text-ui-base text-secondary">{t('heroBody')}</p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <CtaLink href="/signup">{t('startFree')}</CtaLink>
                <CtaLink href="/login" variant="secondary">
                  {t('signIn')}
                </CtaLink>
              </div>

              <p className="text-ui-sm text-tertiary">{t('heroCaption')}</p>

              <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-subtle pt-6">
                {specs.map((spec) => (
                  <div key={spec.label} className="flex flex-col gap-1">
                    <dt className="font-mono text-ui-xs uppercase tracking-eyebrow text-tertiary">
                      {spec.label}
                    </dt>
                    <dd className="text-ui-sm font-medium text-primary">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="min-w-0">
              <DemoSession />
              <p className="mt-3 max-w-measure text-ui-xs tracking-ui text-tertiary">
                {t('demo.hint')}
              </p>
            </div>
          </div>
        </section>

        {/* Showcase: live NoteDoc rendering paired with FSRS cards. */}
        <section className="border-t border-subtle">
          <div className="mx-auto flex w-full max-w-deck flex-col gap-6 px-4 py-12 tablet:px-6 laptop:py-16">
            <div className="flex flex-col gap-2">
              <p className="font-mono text-ui-xs font-medium uppercase tracking-eyebrow text-tertiary">
                {t('showcase.eyebrow')}
              </p>
              <h2 className="font-serif text-read-h2 font-semibold text-balance text-primary">
                {t('showcase.title')}
              </h2>
              <p className="max-w-measure text-ui-base text-secondary">
                {t('showcase.body')}
              </p>
            </div>

            <NoteShowcase />
          </div>
        </section>

        {/* Capabilities: the four surfaces built for STEM coursework. */}
        <section className="border-t border-subtle">
          <div className="mx-auto flex w-full max-w-deck flex-col gap-6 px-4 py-12 tablet:px-6 laptop:py-16">
            <div className="flex flex-col gap-2">
              <p className="font-mono text-ui-xs font-medium uppercase tracking-eyebrow text-tertiary">
                {t('features.eyebrow')}
              </p>
              <h2 className="font-serif text-read-h2 font-semibold text-balance text-primary">
                {t('features.title')}
              </h2>
            </div>

            <div className="grid gap-4 tablet:grid-cols-2">
              {capabilities.map((item) => (
                <article
                  key={item.title}
                  className="flex flex-col gap-2 rounded-lg border border-subtle bg-raised p-6"
                >
                  <p className="font-mono text-ui-xs font-medium uppercase tracking-eyebrow text-tertiary">
                    {item.eyebrow}
                  </p>
                  <h3 className="text-ui-lg font-semibold text-primary">{item.title}</h3>
                  <p className="text-ui-sm text-secondary">{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* The loop: what the product actually is, in three beats. */}
        <section className="border-t border-subtle">
          <div className="mx-auto w-full max-w-deck px-4 py-12 tablet:px-6 laptop:py-16">
            <h2 className="font-serif text-read-h2 font-semibold text-balance text-primary">
              {t('loop.title')}
            </h2>

            <ol className="mt-8 grid gap-8 tablet:grid-cols-3">
              {steps.map((step, i) => (
                <li key={step.title} className="flex flex-col gap-2 border-t border-subtle pt-4">
                  <span className="font-mono text-ui-sm tabular-nums text-tertiary">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="text-ui-lg font-semibold text-primary">{step.title}</h3>
                  <p className="text-ui-sm text-secondary">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Closing: the ask, framed on the ruled-grid signature. */}
        <section className="ruled-grid border-t border-subtle px-4 py-16 tablet:px-6 laptop:py-24">
          <div className="mx-auto flex w-full max-w-measure flex-col items-center gap-4 rounded-lg border border-subtle bg-raised p-6 text-center tablet:p-8">
            <h2 className="font-serif text-read-h2 font-semibold text-balance text-primary">
              {t('closing.title')}
            </h2>
            <p className="text-ui-base text-secondary">{t('closing.body')}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <CtaLink href="/signup">{t('startFree')}</CtaLink>
              <CtaLink href="/login" variant="secondary">
                {t('signIn')}
              </CtaLink>
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
    </>
  );
}
