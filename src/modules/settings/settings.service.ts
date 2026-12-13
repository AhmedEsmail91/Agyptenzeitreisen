import 'server-only';

import { cache } from 'react';

import { env } from '@/config/env';
import { AppError } from '@/lib/http/errors';
import * as repository from './settings.repository';
import {
  evaluateReservationAvailability,
  type AvailabilityResult,
} from './reservation-availability';
import { visibleReviewPlatforms } from './review-platforms';
import { DEFAULT_SITE_SETTINGS, type ReservationSettings, type SiteSettings } from './settings.types';
import type { UpdateSettingsInput } from './settings.schema';

/**
 * Site settings.
 *
 * `getSiteSettings` never throws and never returns null: the public site renders on
 * every request, including the very first one before an admin has saved anything,
 * and including a moment when the database is unreachable. A missing WhatsApp number
 * hides the button; it does not take the site down.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    return (await repository.findSettings()) ?? DEFAULT_SITE_SETTINGS;
  } catch (error) {
    console.error('[settings] failed to load site settings, using defaults', error);
    return DEFAULT_SITE_SETTINGS;
  }
});

/** Admin path — failures here must surface, so this one is not swallowed. */
export async function updateSiteSettings(input: UpdateSettingsInput): Promise<SiteSettings> {
  return repository.upsertSettings(input);
}

export async function getSiteSettingsForAdmin(): Promise<SiteSettings> {
  return (await repository.findSettings()) ?? DEFAULT_SITE_SETTINGS;
}

/* -------------------------------------------------------------------------- *
 * Reservation availability
 * -------------------------------------------------------------------------- */

/** The timezone the reservation hours are read in: the admin's choice, else the deployment's. */
export function resolveBusinessTimezone(reservation: ReservationSettings): string {
  return reservation.timezone || env.SITE_TIMEZONE;
}

export function evaluateAvailability(
  reservation: ReservationSettings,
  now: Date = new Date(),
): AvailabilityResult {
  return evaluateReservationAvailability(
    { ...reservation, timezone: resolveBusinessTimezone(reservation) },
    now,
  );
}

/** For rendering the form: the current state, from the request-cached settings. */
export async function getReservationAvailability(): Promise<{
  availability: AvailabilityResult;
  settings: SiteSettings;
}> {
  const settings = await getSiteSettings();
  return { availability: evaluateAvailability(settings.reservation), settings };
}

export class ReservationsUnavailableError extends AppError {
  readonly availability: AvailabilityResult;

  constructor(availability: AvailabilityResult) {
    super('RESERVATIONS_UNAVAILABLE', 'Reservation requests are not being accepted at the moment', 409);
    this.availability = availability;
  }
}

/**
 * The server-side gate every reservation submission passes through.
 *
 * Reads the settings straight from the database rather than through the defaults
 * fallback: if the configuration can't be read, the submission fails (it would fail
 * to save anyway) instead of being judged against "always open".
 */
export async function assertReservationsOpen(now: Date = new Date()): Promise<void> {
  const settings = (await repository.findSettings()) ?? DEFAULT_SITE_SETTINGS;
  const availability = evaluateAvailability(settings.reservation, now);
  if (!availability.open) throw new ReservationsUnavailableError(availability);
}

/* -------------------------------------------------------------------------- *
 * Review platforms
 * -------------------------------------------------------------------------- */

export function getVisibleReviewPlatforms(settings: SiteSettings) {
  return visibleReviewPlatforms(settings.reviewPlatforms);
}
