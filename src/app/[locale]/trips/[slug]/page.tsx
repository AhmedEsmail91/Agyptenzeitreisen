import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';

import { TouristTripJsonLd } from '@/components/seo/JsonLd';
import { TripContentSection, TripList, TripProse } from '@/components/trips/TripContentSection';
import { TripGallery } from '@/components/trips/TripGallery';
import { TripGrid } from '@/components/trips/TripGrid';
import { TripSidebar } from '@/components/trips/TripSidebar';
import { TripStatusBadge } from '@/components/trips/TripStatusBadge';
import { Alert } from '@/components/ui/Alert';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SITE } from '@/config/site';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { buildAlternates } from '@/lib/seo/metadata';
import { isLocalizedEmpty, pickLocale, pickLocaleList } from '@/lib/utils/localized';
import { getReservationAvailability } from '@/modules/settings/settings.service';
import { getPublishedTripBySlug, isIndexableTrip, listUpcomingTrips } from '@/modules/trips/trip.service';

export const dynamic = 'force-dynamic';

type TripPageProps = { params: Promise<{ locale: Locale; slug: string }> };

export async function generateMetadata({ params }: TripPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const trip = await getPublishedTripBySlug(slug);

  if (!trip) {
    const t = await getTranslations({ locale, namespace: 'errors.tripNotFound' });
    return { title: t('title'), robots: { index: false, follow: false } };
  }

  const title = pickLocale(trip.title, locale);
  const description =
    pickLocale(trip.shortDescription, locale) ||
    pickLocale(trip.description, locale).slice(0, 200) ||
    pickLocale(trip.destination, locale);

  return {
    title,
    description,
    alternates: buildAlternates({ pathname: '/trips/[slug]', params: { slug: trip.slug } }, locale),
    // Same rule as the sitemap: a cancelled trip stays reachable but is not indexed.
    ...(isIndexableTrip(trip) ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: 'article',
      title,
      description,
      images: trip.coverImage
        ? [{ url: trip.coverImage.url, width: trip.coverImage.width, height: trip.coverImage.height, alt: title }]
        : undefined,
    },
  };
}

export default async function TripDetailPage({ params }: TripPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const trip = await getPublishedTripBySlug(slug);
  if (!trip) notFound();

  const [{ settings, availability }, t, tCommon, format] = await Promise.all([
    getReservationAvailability(),
    getTranslations({ locale, namespace: 'tripDetail' }),
    getTranslations({ locale, namespace: 'common' }),
    getFormatter({ locale }),
  ]);

  const title = pickLocale(trip.title, locale);
  const destination = pickLocale(trip.destination, locale);
  const location = pickLocale(trip.location, locale);
  const description = pickLocale(trip.description, locale);
  const summary = pickLocale(trip.shortDescription, locale);
  const companyName = pickLocale(settings.companyName, locale) || SITE.name;

  const entertainment = pickLocaleList(trip.entertainment, locale);
  const included = pickLocaleList(trip.includedServices, locale);
  const excluded = pickLocaleList(trip.excludedServices, locale);
  const notes = pickLocaleList(trip.importantNotes, locale);

  // Related trips exclude this one; the rail is hidden when nothing else is live.
  const related = (await listUpcomingTrips(4)).filter((entry) => entry.id !== trip.id).slice(0, 3);

  return (
    <>
      <TouristTripJsonLd trip={trip} locale={locale} companyName={companyName} />

      {/*
        The title sits on a light band beside — not on top of — the photograph, so it
        is always at full contrast.
      */}
      <section className="border-b border-sand bg-surface-sunk">
        <Container size="wide">
          <div className="grid gap-8 py-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
            <div className="min-w-0">
              <Link
                href="/trips"
                className="mb-6 inline-flex min-h-11 w-fit items-center gap-2 text-body font-semibold text-secondary underline underline-offset-4"
              >
                <Icon name="arrow" size={18} flipRtl className="rotate-180" />
                {tCommon('backToTrips')}
              </Link>

              <div className="mb-4 flex flex-wrap items-center gap-2">
                <TripStatusBadge status={trip.effectiveStatus} />
              </div>

              <h1 className="text-h1 font-display font-semibold">{title}</h1>

              <div className="mt-5 flex flex-col gap-2 text-body text-ink">
                {destination ? (
                  <span className="flex items-start gap-2">
                    <Icon name="pin" size={22} className="mt-0.5 shrink-0 text-primary-dark" />
                    <span>
                      {destination}
                      {location ? <span className="text-ink-soft"> – {location}</span> : null}
                    </span>
                  </span>
                ) : null}

                <span className="flex items-center gap-2">
                  <Icon name="calendar" size={22} className="shrink-0 text-primary-dark" />
                  <span className="u-numeric">
                    {trip.startDate && trip.endDate ? (
                      <>
                        {format.dateTime(new Date(trip.startDate), 'long')}
                        {(trip.durationDays ?? 1) > 1 ? ` – ${format.dateTime(new Date(trip.endDate), 'long')}` : ''}
                      </>
                    ) : (
                      tCommon('byArrangement')
                    )}
                  </span>
                </span>
              </div>

              {summary ? <p className="mt-5 text-body-lg text-ink-soft">{summary}</p> : null}
            </div>

            {trip.coverImage ? (
              <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-surface shadow-card">
                <Image
                  src={trip.coverImage.url}
                  alt={pickLocale(trip.coverImage.alt, locale) || title}
                  fill
                  priority
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : null}
          </div>
        </Container>
      </section>

      {/* Full width, between the title band and the details: the photos sell the trip. */}
      {trip.gallery.length > 0 ? (
        <section aria-labelledby="trip-gallery" className="border-b border-sand bg-surface pb-8 pt-10">
          <Container size="wide">
            <h2 id="trip-gallery" className="mb-6 flex items-center gap-3 text-h2 font-display font-semibold">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-warm text-primary-dark">
                <Icon name="image" size={22} />
              </span>
              {t('gallery')}
            </h2>
          </Container>
          <TripGallery images={trip.gallery} locale={locale} tripTitle={title} />
        </section>
      ) : null}

      <Container size="wide" className="py-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0 space-y-8">
            {trip.effectiveStatus === 'COMPLETED' ? (
              <Alert tone="info">{t('completedNotice')}</Alert>
            ) : null}

            {trip.effectiveStatus === 'CANCELLED' ? (
              <Alert tone="warning">{t('cancelledNotice')}</Alert>
            ) : null}

            {description ? (
              <section>
                <h2 className="mb-4 text-h2 font-display font-semibold">{t('overview')}</h2>
                <TripProse text={description} />
              </section>
            ) : null}

            {entertainment.length > 0 ? (
              <TripContentSection icon="sparkles" title={t('entertainment')}>
                <TripList items={entertainment} />
              </TripContentSection>
            ) : null}

            {included.length > 0 ? (
              <TripContentSection icon="check" title={t('included')}>
                <TripList items={included} variant="included" />
              </TripContentSection>
            ) : null}

            {excluded.length > 0 ? (
              <TripContentSection icon="cross" title={t('excluded')}>
                <TripList items={excluded} variant="excluded" />
              </TripContentSection>
            ) : null}

            {!isLocalizedEmpty(trip.transportation) ? (
              <TripContentSection icon="car" title={t('transportation')}>
                <TripProse text={pickLocale(trip.transportation, locale)} />
              </TripContentSection>
            ) : null}

            {!isLocalizedEmpty(trip.meetingPoint) ? (
              <TripContentSection icon="pin" title={t('meetingPoint')}>
                <TripProse text={pickLocale(trip.meetingPoint, locale)} />
              </TripContentSection>
            ) : null}

            {notes.length > 0 ? (
              <TripContentSection icon="info" title={t('notes')}>
                <TripList items={notes} />
              </TripContentSection>
            ) : null}

            {!isLocalizedEmpty(trip.reservationInformation) ? (
              <TripContentSection icon="wallet" title={t('reservation')}>
                <TripProse text={pickLocale(trip.reservationInformation, locale)} />
              </TripContentSection>
            ) : null}
          </div>

          <TripSidebar trip={trip} locale={locale} settings={settings} availability={availability} />
        </div>
      </Container>

      {related.length > 0 ? (
        <section className="border-t border-sand bg-surface-sunk py-16">
          <Container>
            <SectionHeading title={t('relatedTitle')} />
            <div className="mt-8">
              <TripGrid trips={related} locale={locale} />
            </div>
          </Container>
        </section>
      ) : null}
    </>
  );
}
