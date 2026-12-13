import { getTranslations } from 'next-intl/server';

import { Icon } from '@/components/ui/Icon';
import { LOCALE_TAG, type Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import { buildWhatsappUrl, formatPhoneForDisplay } from '@/lib/utils/whatsapp';
import type { AvailabilityResult } from '@/modules/settings/reservation-availability';
import { resolveBusinessTimezone } from '@/modules/settings/settings.service';
import type { SiteSettings } from '@/modules/settings/settings.types';

/**
 * Shown instead of the enquiry form (and in the trip sidebar) when the office is
 * not accepting reservation requests — the "Reservations disabled" mode, or outside
 * the scheduled hours.
 *
 * It says why, says when requests open again (in the business timezone, named in
 * words), and always offers the phone and WhatsApp as a way forward, so a visitor
 * is never left at a dead end.
 */
export async function ReservationUnavailableNotice({
  availability,
  settings,
  locale,
  compact = false,
}: {
  availability: Extract<AvailabilityResult, { open: false }>;
  settings: SiteSettings;
  locale: Locale;
  compact?: boolean;
}) {
  const [t, tCommon, tSocial] = await Promise.all([
    getTranslations({ locale, namespace: 'reservation.availability' }),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: 'social' }),
  ]);

  const reservation = settings.reservation;
  const custom = pickLocale(reservation.unavailableMessage, locale);
  const fallback = availability.reason === 'DISABLED' ? t('disabled') : t('outsideHours');

  const weekdayName = (day: number) => tCommon(`weekdays.${day}`);

  let nextLine = '';
  let hoursLine = '';

  if (availability.reason === 'OUTSIDE_HOURS') {
    const zone = resolveBusinessTimezone(reservation);

    if (availability.next) {
      const { daysAhead, weekday, time } = availability.next;
      const when =
        daysAhead === 0
          ? tCommon('today')
          : daysAhead === 1
            ? tCommon('tomorrow')
            : t('nextOpeningWeekday', { weekday: weekdayName(weekday) });
      nextLine = t('nextOpening', { when, time });
    }

    hoursLine = t('hours', {
      days: formatDayRanges(reservation.days, weekdayName),
      start: reservation.startTime,
      end: reservation.endTime,
      timezone: timeZoneLabel(zone, LOCALE_TAG[locale]),
    });
  }

  const phone = settings.contactPhone || settings.whatsappNumber;
  const whatsappUrl = settings.whatsappNumber
    ? buildWhatsappUrl(settings.whatsappNumber, pickLocale(settings.whatsappMessage, locale) || tSocial('whatsappDefaultMessage'))
    : '';

  return (
    <div role="status" className="rounded-lg border-2 border-warning/40 bg-surface-sunk p-5 sm:p-6">
      <p className="flex items-start gap-3 text-body font-semibold text-ink">
        <Icon name="clock" size={24} className="mt-0.5 shrink-0 text-warning" />
        <span>{custom || fallback}</span>
      </p>

      {nextLine ? <p className="mt-3 text-body text-ink">{nextLine}</p> : null}
      {hoursLine && !compact ? <p className="mt-1 text-body-sm text-ink-soft">{hoursLine}</p> : null}

      {phone || whatsappUrl ? (
        <div className="mt-4 border-t border-sand pt-4">
          <p className="text-body-sm text-ink-soft">{t('alternatives')}</p>
          <ul className="mt-2 flex flex-col gap-2">
            {phone ? (
              <li>
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="inline-flex min-h-11 items-center gap-2 text-body font-bold text-secondary underline underline-offset-4"
                >
                  <Icon name="phone" size={20} className="text-primary-dark" />
                  <span className="u-numeric">{formatPhoneForDisplay(phone)}</span>
                </a>
              </li>
            ) : null}
            {whatsappUrl ? (
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-body font-bold text-secondary underline underline-offset-4"
                >
                  <Icon name="whatsapp" size={20} className="text-success" />
                  {tSocial('platforms.whatsapp')}
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** `[1,2,3,4,5,7]` → "Monday–Friday, Sunday". Consecutive days collapse into ranges. */
function formatDayRanges(days: number[], name: (day: number) => string): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  const ranges: [number, number][] = [];

  for (const day of sorted) {
    const last = ranges.at(-1);
    if (last && day === last[1] + 1) last[1] = day;
    else ranges.push([day, day]);
  }

  return ranges
    .map(([from, to]) => (from === to ? name(from) : to === from + 1 ? `${name(from)}, ${name(to)}` : `${name(from)}–${name(to)}`))
    .join(', ');
}

/** "Central European Time" / "Mitteleuropäische Zeit" rather than an IANA id. */
function timeZoneLabel(timeZone: string, localeTag: string): string {
  try {
    const part = new Intl.DateTimeFormat(localeTag, { timeZone, timeZoneName: 'longGeneric' })
      .formatToParts(new Date())
      .find((entry) => entry.type === 'timeZoneName');
    return part?.value ?? timeZone;
  } catch {
    return timeZone;
  }
}
