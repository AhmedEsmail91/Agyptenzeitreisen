import Image from 'next/image';
import { getFormatter, getTranslations } from 'next-intl/server';

import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { SITE } from '@/config/site';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import { buildWhatsappUrl, formatPhoneForDisplay } from '@/lib/utils/whatsapp';
import { MAX_TRAVELLERS } from '@/modules/reservations/reservation.schema';
import type { AvailabilityResult } from '@/modules/settings/reservation-availability';
import type { SiteSettings } from '@/modules/settings/settings.types';
import type { TripWithDerived } from '@/modules/trips/trip.types';
import { ReservationForm } from './ReservationForm';
import { ReservationUnavailableNotice } from './ReservationUnavailableNotice';

/**
 * Shared by the general enquiry page and the per-trip enquiry page: the form (or
 * the "not accepting requests" notice) beside a summary of the chosen trip and the
 * direct ways to reach the office.
 */
export async function EnquiryPageBody({
  locale,
  settings,
  availability,
  trip,
}: {
  locale: Locale;
  settings: SiteSettings;
  availability: AvailabilityResult;
  trip: TripWithDerived | null;
}) {
  const [t, tDetail, tCommon, format] = await Promise.all([
    getTranslations({ locale, namespace: 'reservation.page' }),
    getTranslations({ locale, namespace: 'tripDetail' }),
    getTranslations({ locale, namespace: 'common' }),
    getFormatter({ locale }),
  ]);

  const tripTitle = trip ? pickLocale(trip.title, locale) : '';
  const tripBookable = trip ? trip.reservationOpen : true;
  const maxTravellers =
    trip && trip.hasSeatLimit
      ? Math.max(1, Math.min(MAX_TRAVELLERS, trip.availableSeats ?? MAX_TRAVELLERS))
      : MAX_TRAVELLERS;
  const phone = settings.contactPhone;
  const whatsapp = settings.whatsappNumber;

  return (
    <section className="bg-surface py-12 sm:py-16">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
          <div className="min-w-0">
            {!availability.open ? (
              <ReservationUnavailableNotice availability={availability} settings={settings} locale={locale} />
            ) : !tripBookable ? (
              <div className="rounded-lg border-2 border-warning/40 bg-surface-warm p-6 text-body-lg" role="status">
                {tDetail('notBookable')}
              </div>
            ) : (
              <ReservationForm
                locale={locale}
                tripSlug={trip?.slug}
                showPreferredDate={!trip}
                maxTravellers={maxTravellers}
              />
            )}
          </div>

          <aside className="flex flex-col gap-6">
            {trip ? (
              <div className="overflow-hidden rounded-lg border border-sand bg-surface shadow-card">
                {trip.coverImage ? (
                  <div className="relative aspect-[3/2] bg-surface-sunk">
                    <Image
                      src={trip.coverImage.url}
                      alt={pickLocale(trip.coverImage.alt, locale) || tripTitle}
                      fill
                      sizes="(min-width: 1024px) 22rem, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <div className="p-5">
                  <p className="u-label text-primary-dark">{t('tripSummary')}</p>
                  <h2 className="mt-2 text-h3 font-display font-semibold">{tripTitle}</h2>
                  <div className="mt-4 flex flex-col gap-2 text-body">
                    <p className="flex items-start gap-2">
                      <Icon name="calendar" size={20} className="mt-1 shrink-0 text-primary-dark" />
                      <span className="u-numeric">
                        <span className="sr-only">{tDetail('schedule')}: </span>
                        {trip.startDate && trip.endDate
                          ? `${format.dateTime(new Date(trip.startDate), 'long')} – ${format.dateTime(new Date(trip.endDate), 'long')}`
                          : tCommon('byArrangement')}
                      </span>
                    </p>
                    {trip.price > 0 ? (
                      <p className="font-semibold">
                        {format.number(trip.price, { style: 'currency', currency: trip.currency, maximumFractionDigits: 0 })}{' '}
                        <span className="font-normal text-ink-soft">{tDetail('price')}</span>
                      </p>
                    ) : null}
                  </div>
                  <Link
                    href={{ pathname: '/trips/[slug]', params: { slug: trip.slug } }}
                    className="mt-4 inline-flex items-center gap-2 text-body font-semibold text-secondary underline underline-offset-4 hover:text-primary-dark"
                  >
                    <Icon name="arrow" size={18} className="rotate-180" />
                    {tCommon('backToTrip')}
                  </Link>
                </div>
              </div>
            ) : null}

            <div className="rounded-lg border border-sand bg-surface-cool p-5">
              <p className="text-body font-semibold text-secondary">{t('directTitle')}</p>
              <ul className="mt-3 flex flex-col gap-3 text-body">
                {phone ? (
                  <li>
                    <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-2 font-semibold text-secondary hover:underline">
                      <Icon name="phone" size={20} className="text-primary-dark" />
                      <span className="u-numeric">{formatPhoneForDisplay(phone)}</span>
                    </a>
                  </li>
                ) : null}
                {whatsapp ? (
                  <li>
                    <a
                      href={buildWhatsappUrl(whatsapp, tDetail('whatsappMessage', { trip: tripTitle || pickLocale(settings.companyName, locale) || SITE.name }))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 font-semibold text-secondary hover:underline"
                    >
                      <Icon name="whatsapp" size={20} className="text-primary-dark" />
                      {tDetail('bookViaWhatsapp')}
                    </a>
                  </li>
                ) : null}
              </ul>
              <p className="mt-4 text-body-sm text-ink-soft">{t('noPayment')}</p>
            </div>
          </aside>
        </div>
      </Container>
    </section>
  );
}
