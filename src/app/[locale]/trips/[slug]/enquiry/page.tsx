import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { EnquiryPageBody } from '@/components/reservations/EnquiryPageBody';
import { PageHeader } from '@/components/ui/PageHeader';
import type { Locale } from '@/i18n/routing';
import { buildAlternates } from '@/lib/seo/metadata';
import { pickLocale } from '@/lib/utils/localized';
import { getReservationAvailability } from '@/modules/settings/settings.service';
import { getPublishedTripBySlug } from '@/modules/trips/trip.service';

export const dynamic = 'force-dynamic';

type TripEnquiryPageProps = { params: Promise<{ locale: Locale; slug: string }> };

export async function generateMetadata({ params }: TripEnquiryPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const [trip, t] = await Promise.all([
    getPublishedTripBySlug(slug),
    getTranslations({ locale, namespace: 'reservation.page' }),
  ]);
  if (!trip) return { robots: { index: false, follow: false } };

  return {
    title: t('titleForTrip', { trip: pickLocale(trip.title, locale) }),
    description: t('subtitle'),
    // A form page adds nothing to search results that the trip page doesn't.
    robots: { index: false, follow: true },
    alternates: buildAlternates({ pathname: '/trips/[slug]/enquiry', params: { slug: trip.slug } }, locale),
  };
}

/** A reservation request for one trip. */
export default async function TripEnquiryPage({ params }: TripEnquiryPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const trip = await getPublishedTripBySlug(slug);
  if (!trip) notFound();

  const [{ settings, availability }, t] = await Promise.all([
    getReservationAvailability(),
    getTranslations({ locale, namespace: 'reservation.page' }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('titleForTrip', { trip: pickLocale(trip.title, locale) })}
        subtitle={t('subtitle')}
      />
      <EnquiryPageBody locale={locale} settings={settings} availability={availability} trip={trip} />
    </>
  );
}
