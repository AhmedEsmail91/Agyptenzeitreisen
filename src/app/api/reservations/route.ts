import {
  handleCreateReservation,
  handleListReservations,
} from '@/modules/reservations/reservation.controller';
import { withApiHandler } from '@/lib/http/handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Admin: the reservation request inbox. */
export const GET = withApiHandler((request) => handleListReservations(request));

/** Public: submit a reservation request (same-origin, rate limited, availability-checked). */
export const POST = withApiHandler((request) => handleCreateReservation(request));
