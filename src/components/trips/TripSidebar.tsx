import { getFormatter, getTranslations } from 'next-intl/server';

import { ReservationUnavailableNotice } from '@/components/reservations/ReservationUnavailableNotice';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import { buildWhatsappUrl } from '@/lib/utils/whatsapp';
import type { AvailabilityResult } from '@/modules/settings/reservation-availability';
import type { SiteSettings } from '@/modules/settings/settings.types';
import type { TripWithDerived } from '@/modules/trips/trip.types';

/**
 * The reservation panel: price, dates, availability, and the way to reserve.
 *
 * There is no online payment and no booking engine. The main action opens the
 * no-obligation enquiry form for this trip; WhatsApp and a phone call stay
 * available underneath for visitors who prefer to talk. Two independent conditions
 * decide whether the form is offered:
 *
 * - the *trip* is bookable (published, not over, inside its own reservation window,
 *   seats left) — `trip.reservationOpen`, computed in trip.service.ts;
 * - the *office* is accepting requests right now — Settings → Reservations,
 *   evaluated on the server in the business timezone.
 */
export async function TripSidebar({
  trip,
  locale,
  settings,
  availability,
}: {
  trip: TripWithDerived;
  locale: Locale;
  settings: SiteSettings;
  availability: AvailabilityResult;
}) {
  const [t, tCard, tCommon, format] = await Promise.all([
    getTranslations({ locale, namespace: 'tripDetail' }),
    getTranslations({ locale, namespace: 'trips.card' }),
    getTranslations({ locale, namespace: 'common' }),
    getFormatter({ locale }),
  ]);

  const title = pickLocale(trip.title, locale);
  const whatsappUrl = settings.whatsappNumber
    ? buildWhatsappUrl(settings.whatsappNumber, t('whatsappMessage', { trip: title }))
    : '';
  const isActive = trip.effectiveStatus === 'UPCOMING' || trip.effectiveStatus === 'ONGOING';

  /*
   * `reservationState` is computed in the service against the company's timezone.
   * Reading the clock here instead would make this component impure.
   */
  const reservationNote = ((): { text: string; tone: 'open' | 'closed' } | null => {
    switch (trip.reservationState) {
      case 'not-yet-open':
        return trip.reservationStartDate
          ? {
              text: t('reservationOpensOn', { date: format.dateTime(new Date(trip.reservationStartDate), 'long') }),
              tone: 'closed',
            }
          : null;
      case 'open':
        return trip.reservationEndDate
          ? {
              text: t('reservationOpen', { date: format.dateTime(new Date(trip.reservationEndDate), 'long') }),
              tone: 'open',
            }
          : null;
      case 'closed':
        return { text: t('reservationClosed'), tone: 'closed' };
      default:
        return null;
    }
  })();

  return (
    <aside className="lg:sticky lg:top-40">
      <div className="overflow-hidden rounded-lg border border-sand bg-surface shadow-card">
        <div className="border-b border-sand bg-surface-sunk px-6 py-5">
          <p className="text-body-sm text-ink-soft">{t('price')}</p>
          <p className="u-numeric mt-1 text-h1 font-bold text-secondary">
            {format.number(trip.price, { style: 'currency', currency: trip.currency, maximumFractionDigits: 0 })}
          </p>
        </div>

        <dl className="divide-y divide-sand">
          {trip.startDate && trip.endDate && trip.durationDays !== null ? (
            <>
              <Row icon="calendar" label={t('startDate')}>
                <span className="u-numeric">{format.dateTime(new Date(trip.startDate), 'long')}</span>
              </Row>
              <Row icon="calendar" label={t('endDate')}>
                <span className="u-numeric">{format.dateTime(new Date(trip.endDate), 'long')}</span>
              </Row>
              <Row icon="clock" label={t('duration')}>
                {tCard('duration', { count: trip.durationDays })}
              </Row>
            </>
          ) : (
            <Row icon="calendar" label={t('schedule')}>
              {tCommon('byArrangement')}
            </Row>
          )}
          {isActive && trip.hasSeatLimit ? (
            <Row icon="users" label={t('availability')}>
              <span className="u-numeric">
                {trip.soldOut
                  ? tCard('soldOut')
                  : t('seatsAvailable', { available: trip.availableSeats ?? 0, capacity: trip.capacity ?? 0 })}
              </span>
            </Row>
          ) : null}
        </dl>

        {reservationNote ? (
          <p
            className={
              reservationNote.tone === 'open'
                ? 'border-t border-sand bg-success/8 px-6 py-3 text-body-sm font-semibold text-success'
                : 'border-t border-sand bg-warning/8 px-6 py-3 text-body-sm font-semibold text-warning'
            }
          >
            {reservationNote.text}
          </p>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-sand p-5">
          {trip.reservationOpen ? (
            availability.open ? (
              <>
                <Button
                  as={Link}
                  href={{ pathname: '/trips/[slug]/enquiry', params: { slug: trip.slug } }}
                  variant="primary"
                  size="lg"
                  fullWidth
                >
                  {t('enquireCta')}
                </Button>
                <p className="text-center text-body-sm text-ink-soft">{t('enquireHint')}</p>
              </>
            ) : (
              <ReservationUnavailableNotice availability={availability} settings={settings} locale={locale} compact />
            )
          ) : isActive ? (
            <p className="text-body-sm font-semibold text-ink-soft">{t('notBookable')}</p>
          ) : null}

          {whatsappUrl ? (
            <Button as="a" href={whatsappUrl} target="_blank" rel="noopener noreferrer" variant="outline" fullWidth>
              <Icon name="whatsapp" size={22} />
              {t('bookViaWhatsapp')}
            </Button>
          ) : null}

          {settings.contactPhone ? (
            <Button
              as="a"
              href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`}
              variant="ghost"
              fullWidth
              aria-label={`${tCommon('callUs')}: ${settings.contactPhone}`}
            >
              <Icon name="phone" size={20} />
              {t('contactUs')}
            </Button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

function Row({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-6 py-3.5">
      <dt className="flex items-center gap-2.5 text-body-sm text-ink-soft">
        <Icon name={icon} size={20} className="text-primary-dark" />
        {label}
      </dt>
      <dd className="text-end text-body font-semibold text-secondary">{children}</dd>
    </div>
  );
}
