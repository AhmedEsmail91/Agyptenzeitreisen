import 'server-only';

import { after, type NextResponse } from 'next/server';

import { RateLimitError } from '@/lib/http/errors';
import { created, ok, type ApiSuccess } from '@/lib/http/response';
import { clientIp, rateLimit } from '@/lib/security/rate-limit';
import { requireAdmin } from '@/modules/auth/auth.service';
import type { Paginated } from '@/types/common';
import {
  createReservationSchema,
  reservationQuerySchema,
  updateReservationSchema,
} from './reservation.schema';
import { notifyNewReservation } from './reservation.notify';
import * as service from './reservation.service';
import type { ReservationRequest } from './reservation.types';

/** Per-IP budget for the public form: generous for a family enquiring about several trips, useless to a bot. */
const SUBMIT_LIMIT = 8;
/**
 * When no proxy reports the client address every visitor shares one key, so the
 * budget is site-wide rather than per person: it must be large enough that real
 * customers are never turned away, while still capping a flood.
 */
const SHARED_SUBMIT_LIMIT = 120;
const SUBMIT_WINDOW_MS = 10 * 60 * 1000;

/** The name of the hidden "website" field humans never fill in. */
const HONEYPOT_FIELD = 'website';

/**
 * Public: submit a reservation request. Returns only the new id and status — the
 * customer's own data is not echoed back.
 */
export async function handleCreateReservation(
  request: Request,
): Promise<NextResponse<ApiSuccess<{ id: string; status: string }>>> {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  const ip = clientIp(request);
  const limit = rateLimit(
    `reservation:${ip}`,
    ip === 'unknown' ? SHARED_SUBMIT_LIMIT : SUBMIT_LIMIT,
    SUBMIT_WINDOW_MS,
  );
  if (!limit.allowed) throw new RateLimitError(limit.retryAfterSeconds);

  /*
   * A filled honeypot is a bot. It gets the same success response a person would, so
   * it learns nothing — and nothing is stored.
   */
  if (typeof body[HONEYPOT_FIELD] === 'string' && body[HONEYPOT_FIELD].trim() !== '') {
    return created({ id: 'received', status: 'NEW' });
  }

  const input = createReservationSchema.parse(body);
  const reservation = await service.createReservationRequest(input);

  // E-mail the office once the customer has their answer; never blocks or fails the request.
  after(() => notifyNewReservation(reservation));

  return created({ id: reservation.id, status: reservation.status });
}

export async function handleListReservations(
  request: Request,
): Promise<NextResponse<ApiSuccess<Paginated<ReservationRequest>>>> {
  await requireAdmin();

  const query = reservationQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams.entries()),
  );

  return ok(await service.listReservations(query));
}

export async function handleUpdateReservation(
  request: Request,
  id: string,
): Promise<NextResponse<ApiSuccess<ReservationRequest>>> {
  await requireAdmin();

  const body: unknown = await request.json().catch(() => ({}));
  const input = updateReservationSchema.parse(body);

  return ok(await service.updateReservation(id, input));
}
