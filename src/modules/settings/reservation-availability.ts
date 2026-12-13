/**
 * Reservation availability — when the website accepts reservation *requests*.
 *
 * This decides whether a visitor may submit the enquiry form right now. It has
 * nothing to do with a trip's departure dates, seats or its own reservation window
 * (see trip.service.ts); those are trip availability. This is the office's intake
 * schedule, configured in Settings → Reservations.
 *
 * Pure and import-free on purpose: it is the rule the server enforces on every
 * submission, so it is unit-tested directly (tests/reservation-availability.test.ts)
 * and can be reasoned about without a database.
 *
 * Time is always evaluated in the *business* timezone, never the visitor's: a
 * request sent at 23:30 from Hamburg is 00:30 in Cairo, and the office's hours are
 * the ones that count.
 */

export const RESERVATION_MODES = ['ALWAYS_OPEN', 'SCHEDULED', 'DISABLED'] as const;
export type ReservationMode = (typeof RESERVATION_MODES)[number];

/** ISO weekdays: 1 = Monday … 7 = Sunday. */
export const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export type IsoWeekday = (typeof ISO_WEEKDAYS)[number];

/** `HH:mm`, 24-hour clock. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type AvailabilityConfig = {
  mode: ReservationMode;
  /** Operating days, ISO numbering. Only read in `SCHEDULED` mode. */
  days: number[];
  /** Opening time, inclusive. */
  startTime: string;
  /** Closing time, exclusive. Must be later than `startTime` on the same day. */
  endTime: string;
  /** IANA zone, e.g. `Europe/Berlin`. */
  timezone: string;
};

export type NextOpening = {
  /** ISO weekday the office next opens. */
  weekday: IsoWeekday;
  /** Opening time on that day, `HH:mm`. */
  time: string;
  /** 0 = later today, 1 = tomorrow, … up to 7. */
  daysAhead: number;
};

export type AvailabilityResult =
  | { open: true; reason: 'ALWAYS_OPEN' | 'WITHIN_HOURS' }
  | { open: false; reason: 'DISABLED' }
  | { open: false; reason: 'OUTSIDE_HOURS'; next: NextOpening | null };

const WEEKDAY_BY_SHORT_NAME: Record<string, IsoWeekday> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(0);
    return true;
  } catch {
    return false;
  }
}

/** Minutes since midnight for `HH:mm`, or `null` when the value is malformed. */
export function parseTime(value: string): number | null {
  const match = TIME_PATTERN.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * The weekday and the minute of the day of an instant, as a wall clock in
 * `timeZone` shows them. `Intl` handles daylight-saving transitions, so there is no
 * offset arithmetic here.
 */
export function zonedClock(date: Date, timeZone: string): { weekday: IsoWeekday; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';

  const weekday = WEEKDAY_BY_SHORT_NAME[get('weekday')] ?? 1;
  const hours = Number(get('hour')) % 24;
  const minutes = Number(get('minute'));

  return { weekday, minutes: hours * 60 + minutes };
}

export function evaluateReservationAvailability(
  config: AvailabilityConfig,
  now: Date = new Date(),
): AvailabilityResult {
  if (config.mode === 'DISABLED') return { open: false, reason: 'DISABLED' };
  if (config.mode === 'ALWAYS_OPEN') return { open: true, reason: 'ALWAYS_OPEN' };

  const start = parseTime(config.startTime);
  const end = parseTime(config.endTime);
  const days = new Set(config.days);

  // A schedule that can never open (validated against on save, but guarded here so a
  // hand-edited document fails closed rather than open).
  if (start === null || end === null || end <= start || days.size === 0) {
    return { open: false, reason: 'OUTSIDE_HOURS', next: null };
  }

  const timeZone = isValidTimeZone(config.timezone) ? config.timezone : 'UTC';
  const clock = zonedClock(now, timeZone);

  if (days.has(clock.weekday) && clock.minutes >= start && clock.minutes < end) {
    return { open: true, reason: 'WITHIN_HOURS' };
  }

  return { open: false, reason: 'OUTSIDE_HOURS', next: findNextOpening(clock, days, start, config.startTime) };
}

function findNextOpening(
  clock: { weekday: IsoWeekday; minutes: number },
  days: Set<number>,
  start: number,
  startTime: string,
): NextOpening | null {
  // Later today, when today is an operating day and opening time hasn't passed yet.
  if (days.has(clock.weekday) && clock.minutes < start) {
    return { weekday: clock.weekday, time: startTime, daysAhead: 0 };
  }

  for (let daysAhead = 1; daysAhead <= 7; daysAhead += 1) {
    const weekday = (((clock.weekday - 1 + daysAhead) % 7) + 1) as IsoWeekday;
    if (days.has(weekday)) return { weekday, time: startTime, daysAhead };
  }

  return null;
}
