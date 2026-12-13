import type { ReactNode } from 'react';

import { Container } from './Container';

/**
 * The light, warm title band that opens every inner page: an eyebrow, the page
 * heading and one sentence of orientation.
 */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-b-4 border-primary bg-surface-cool">
      <Container>
        <div className="max-w-3xl py-12 sm:py-16">
          {eyebrow ? (
            <p className="u-label mb-4 flex items-center gap-3 text-primary-dark">
              <span aria-hidden className="u-accent-rule h-px w-8 shrink-0" />
              {eyebrow}
            </p>
          ) : null}

          <h1 className="text-h1 font-display font-semibold">{title}</h1>

          {subtitle ? <p className="mt-4 text-body-lg text-ink-soft">{subtitle}</p> : null}

          {children ? <div className="mt-6">{children}</div> : null}
        </div>
      </Container>
    </section>
  );
}
