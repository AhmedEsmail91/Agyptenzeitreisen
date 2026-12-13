import 'server-only';

import { AppError, NotFoundError, ValidationError } from '@/lib/http/errors';
import { pickLocale } from '@/lib/utils/localized';
import { assertReservationsOpen } from '@/modules/settings/settings.service';
import { getPublishedTripBySlug } from '@/modules/trips/trip.service';
import type { Paginated } from '@/types/common';
import * as repository from './reservation.repository';
import type { CreateReservationInput, UpdateReservationInput } from './reservation.schema';
import type { ReservationListOptions, ReservationRequest } from './reservation.types';

/**
 * Reservation request rules.
 *
 * Two independent gates, in this order:
 *
 * 1. **Intake availability** (Settings → Reservations): is the office accepting
 *    requests right now? Always open / scheduled hours / disabled, evaluated in the
 *    business timezone. Enforced here, on the server, for every submission — the
 *    form hiding itself is only a courtesy.
 * 2. **Trip availability** (the trip itself): is this trip published, still to run,
 *    inside its own reservation window and not sold out? Unchanged existing rules
 *    from trip.service.ts.
 */
export async function createReservationRequest(
  input: CreateReservationInput,
  now: Date = new Date(),
): Promise<ReservationRequest> {
  await assertReservationsOpen(now);

  let tripId: string | null = null;
  let tripTitle = '';

  if (input.tripSlug) {
    const trip = await getPublishedTripBySlug(input.tripSlug);
    if (!trip) throw new NotFoundError('Trip not found', 'TRIP_NOT_FOUND');

    if (!trip.reservationOpen) {
      throw new AppError('TRIP_NOT_BOOKABLE', 'This trip is not accepting reservation requests', 409);
    }

    if (trip.hasSeatLimit && input.travellers > (trip.availableSeats ?? 0)) {
      throw new ValidationError('The submitted data is invalid', { travellers: ['notEnoughSeats'] });
    }

    tripId = trip.id;
    // Staff read the inbox in either language; German is the business's primary one.
    tripTitle = pickLocale(trip.title, 'de');
  }

  return repository.insertReservation({
    tripId,
    tripSlug: input.tripSlug,
    tripTitle,
    name: input.name,
    email: input.email,
    phone: input.phone,
    travellers: input.travellers,
    // A trip has fixed dates; the preferred date only means something for general enquiries.
    preferredDate: tripId ? '' : input.preferredDate,
    message: input.message,
    locale: input.locale,
  });
}

export async function listReservations(options: ReservationListOptions): Promise<Paginated<ReservationRequest>> {
  return repository.findReservations(options);
}

export async function updateReservation(id: string, input: UpdateReservationInput): Promise<ReservationRequest> {
  const updated = await repository.updateReservationById(id, input);
  if (!updated) throw new NotFoundError('Reservation request not found', 'RESERVATION_NOT_FOUND');
  return updated;
}

export async function getReservationCounts() {
  return repository.countReservationsByStatus();
}
