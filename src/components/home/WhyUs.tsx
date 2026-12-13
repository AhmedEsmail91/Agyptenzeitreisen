import { getTranslations } from 'next-intl/server';

import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { VALUE_PILLARS } from '@/config/navigation';
import type { Locale } from '@/i18n/routing';

/**
 * Four plain promises, each with a pictogram in a warm medallion, a short title
 * and one sentence of explanation.
 */
export async function WhyUs({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'home.why' });

  return (
    <section className="border-t border-sand bg-surface py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')} />

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PILLARS.map((pillar) => (
            <li
              key={pillar.key}
              className="rounded-lg border border-sand bg-surface-sunk p-6"
            >
              <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-surface-warm text-primary-dark">
                <Icon name={pillar.icon} size={28} />
              </span>

              <h3 className="text-h3 font-display">{t(`items.${pillar.key}.title`)}</h3>
              <p className="mt-2 text-body text-ink-soft">{t(`items.${pillar.key}.body`)}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
