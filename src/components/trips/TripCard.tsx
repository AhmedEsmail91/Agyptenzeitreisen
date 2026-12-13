import { getFormatter, getTranslations } from 'next-intl/server';
import Image from 'next/image';

import { TripStatusBadge } from './TripStatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';
import { pickLocale } from '@/lib/utils/localized';
import type { TripWithDerived } from '@/modules/trips/trip.types';

/**
 * The trip card: photograph, title, destination, dates, duration, price and a
 * visible "View trip" action.
 *
 * Built for readers who don't scan quickly: every fact has its own line with an
 * icon, the price says what it covers ("per person"), and the action is written out
 * as text that *looks* like a button rather than relying on the whole card being
 * clickable. The whole card is still one link (a single tab stop) for convenience.
 */
export async function TripCard({
  trip,
  locale,
  priority = false,
  headingLevel = 3,
}: {
  trip: TripWithDerived;
  locale: Locale;
  priority?: boolean;
  /**
   * `h3` under a section that has its own `h2` (the homepage rails), `h2` on a
   * listing page where the card headings sit directly under the page `h1`.
   */
  headingLevel?: 2 | 3;
}) {
  const [t, tCommon, format] = await Promise.all([
    getTranslations({ locale, namespace: 'trips.card' }),
    getTranslations({ locale, namespace: 'common' }),
    getFormatter({ locale }),
  ]);

  const title = pickLocale(trip.title, locale);
  const destination = pickLocale(trip.destination, locale);
  const summary = pickLocale(trip.shortDescription, locale);
  const coverAlt = trip.coverImage ? pickLocale(trip.coverImage.alt, locale) || title : title;

  const startDate = trip.startDate ? new Date(trip.startDate) : null;
  const endDate = trip.endDate ? new Date(trip.endDate) : null;
  const sameDay = trip.durationDays === 1;
  // Seats are only worth announcing for an active trip that has a seat limit.
  const showAvailability =
    trip.hasSeatLimit && (trip.effectiveStatus === 'UPCOMING' || trip.effectiveStatus === 'ONGOING');

  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-lg border border-sand bg-surface shadow-card transition-shadow duration-200 hover:shadow-lifted">
      {/*
        Fixed 3:2 frame (the recommended upload ratio, see image-guidelines.ts): every
        photo is cropped to it, whatever its own size, so cards always line up.
      */}
      <div className="relative aspect-[3/2] w-full shrink-0 overflow-hidden bg-surface-sunk">
        {trip.coverImage ? (
          <Image
            src={trip.coverImage.url}
            alt={coverAlt}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sand-muted">
            <Icon name="image" size={40} />
          </div>
        )}

        <div className="absolute top-3 flex flex-wrap items-center gap-2 start-3">
          <TripStatusBadge status={trip.effectiveStatus} onImage />
          {trip.featured ? (
            <Badge tone="onDark">
              <Icon name="star" size={15} className="text-primary-dark" />
              {t('featured')}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        {destination ? (
          <p className="mb-2 flex items-center gap-2 text-body-sm font-semibold text-primary-dark">
            <Icon name="pin" size={18} className="shrink-0" />
            <span className="truncate">{destination}</span>
          </p>
        ) : null}

        <Heading className="u-clamp-2 text-h3 font-display font-semibold">
          {/* A stretched link: one focusable target, a real link for keyboards and screen readers. */}
          <Link
            href={{ pathname: '/trips/[slug]', params: { slug: trip.slug } }}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {title}
          </Link>
        </Heading>

        {summary ? <p className="u-clamp-3 mt-2 text-body-sm text-ink-soft">{summary}</p> : null}

        <dl className="mt-4 space-y-2 text-body-sm text-ink">
          <div className="flex items-center gap-2.5">
            <dt>
              <Icon name="calendar" size={19} className="text-primary-dark" />
              <span className="sr-only">{t('dates')}</span>
            </dt>
            <dd className="u-numeric">
              {!startDate || !endDate
                ? tCommon('byArrangement')
                : sameDay
                  ? format.dateTime(startDate, 'long')
                  : `${format.dateTime(startDate, 'short')} – ${format.dateTime(endDate, 'short')}`}
            </dd>
          </div>

          {trip.durationDays !== null ? (
            <div className="flex items-center gap-2.5">
              <dt>
                <Icon name="clock" size={19} className="text-primary-dark" />
                <span className="sr-only">{t('durationLabel')}</span>
              </dt>
              <dd>{t('duration', { count: trip.durationDays })}</dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-sand pt-4">
            <p>
              <span className="block text-caption text-ink-soft">{t('priceFrom')}</span>
              <span className="u-numeric text-h2 font-bold text-secondary">
                {format.number(trip.price, { style: 'currency', currency: trip.currency, maximumFractionDigits: 0 })}
              </span>{' '}
              <span className="text-caption text-ink-soft">{tCommon('perPerson')}</span>
            </p>

            {showAvailability ? (
              <p className={cn('text-body-sm font-bold', trip.soldOut ? 'text-danger' : 'text-success')}>
                {trip.soldOut ? t('soldOut') : t('seatsLeft', { count: trip.availableSeats ?? 0 })}
              </p>
            ) : null}
          </div>

          <span
            aria-hidden
            className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-md border-2 border-secondary text-body font-semibold text-secondary transition-colors duration-150 group-hover:bg-secondary group-hover:text-white"
          >
            {t('details')}
            <Icon name="arrow" size={18} flipRtl />
          </span>
        </div>
      </div>
    </article>
  );
}
