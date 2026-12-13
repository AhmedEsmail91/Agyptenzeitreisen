import { getTranslations } from 'next-intl/server';
import Image from 'next/image';

import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';
import { SITE } from '@/config/site';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import type { SiteSettings } from '@/modules/settings/settings.types';
import type { TripWithDerived } from '@/modules/trips/trip.types';

/**
 * The hero: a bright split layout.
 *
 * Text sits on white — never over a photograph — so the headline is always at full
 * contrast and readable at any size. The photograph beside it is the cover of the
 * trip being promoted, so the company's own Egypt photography does the emotional
 * work and no stock imagery ships with the project. Without a published trip yet,
 * a calm warm panel with the brand mark stands in, never a broken image.
 */
export async function Hero({
  locale,
  settings,
  backdropTrip,
}: {
  locale: Locale;
  settings: SiteSettings;
  backdropTrip?: TripWithDerived;
}) {
  const t = await getTranslations({ locale, namespace: 'home.hero' });

  const tagline = pickLocale(settings.tagline, locale);
  const companyName = pickLocale(settings.companyName, locale) || SITE.name;
  const cover = backdropTrip?.coverImage;
  const coverAlt = cover && backdropTrip
    ? pickLocale(cover.alt, locale) || pickLocale(backdropTrip.title, locale)
    : '';

  const points = ['advice', 'pricing', 'support'] as const;

  return (
    <section className="bg-surface">
      <Container size="wide">
        <div className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:py-20">
          <div className="max-w-2xl">
            <p className="u-label mb-4 text-primary-dark">{tagline || t('eyebrow')}</p>

            <h1 className="text-display font-display font-semibold text-secondary">{t('title')}</h1>

            <p className="mt-6 text-body-lg text-ink-soft">{t('subtitle')}</p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button as={Link} href="/trips" variant="primary" size="lg">
                {t('primaryCta')}
                <Icon name="arrow" size={20} flipRtl />
              </Button>

              <Button as={Link} href="/contact" variant="outline" size="lg">
                {t('secondaryCta')}
              </Button>
            </div>

            <ul className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-6">
              {points.map((point) => (
                <li key={point} className="flex items-center gap-2 text-body font-semibold text-ink">
                  <span className="flex size-7 items-center justify-center rounded-full bg-success text-white">
                    <Icon name="check" size={16} />
                  </span>
                  {t(`points.${point}`)}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            {cover ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-sunk shadow-lifted">
                <Image
                  src={cover.url}
                  alt={coverAlt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center gap-5 rounded-xl border border-sand bg-surface-warm p-8 text-center">
                <Logo companyName={companyName} variant="full" height={140} />
                <p className="max-w-xs text-body-sm text-ink-soft">{t('imageFallback')}</p>
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
