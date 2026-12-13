import { getTranslations } from 'next-intl/server';

import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { HOW_IT_WORKS_STEPS } from '@/config/navigation';
import type { Locale } from '@/i18n/routing';

/**
 * Three numbered steps that explain the reservation hand-off before anyone has to
 * ask: choose, enquire, we call you. It also says plainly that nothing is paid
 * online — a common worry for visitors who are not comfortable buying on the web.
 */
export async function HowItWorks({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'home.how' });

  return (
    <section className="border-t border-sand bg-surface-cool py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')} align="center" />

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step, index) => (
            <li key={step.key} className="flex flex-col rounded-lg border border-sand bg-surface p-6 shadow-hairline">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary font-display text-h3 font-semibold text-white"
                >
                  {index + 1}
                </span>
                <Icon name={step.icon} size={26} className="text-primary-dark" />
              </div>
              <h3 className="mt-5 text-h3 font-display">
                <span className="sr-only">{index + 1}. </span>
                {t(`steps.${step.key}.title`)}
              </h3>
              <p className="mt-2 text-body text-ink-soft">{t(`steps.${step.key}.body`)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
