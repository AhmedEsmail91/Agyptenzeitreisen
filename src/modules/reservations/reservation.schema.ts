import { z } from 'zod';

import { LOCALES } from '@/i18n/routing';
import { SLUG_PATTERN } from '@/lib/utils/slug';
import { RESERVATION_STATUSES } from './reservation.types';

/**
 * Validation for reservation requests.
 *
 * The public schema's messages are *keys*, not sentences: the form shows customers
 * German or English text from `reservation.errors.<key>` in the message
 * catalogues, so one server-side rule produces a correctly translated message in
 * either language. The same schema runs on the server for every submission — the
 * browser's checks are only for convenience.
 */
export const RESERVATION_ERROR_KEYS = [
  'required',
  'tooLong',
  'invalidPhone',
  'invalidEmail',
  'invalidTravellers',
  'invalidDate',
  'consentRequired',
  'invalidTrip',
] as const;
export type ReservationErrorKey = (typeof RESERVATION_ERROR_KEYS)[number];

const key = (value: ReservationErrorKey) => value;

/** Digits plus the separators people actually type: +49 (0)30 123-456 */
export const PHONE_PATTERN = /^\+?[\d\s()/.-]{6,32}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const MAX_TRAVELLERS = 50;

const singleLine = (value: string) => value.replace(/\s+/g, ' ').trim();

export const createReservationSchema = z.object({
  tripSlug: z
    .string()
    .trim()
    .toLowerCase()
    .max(90, key('invalidTrip'))
    .refine((value) => value === '' || SLUG_PATTERN.test(value), key('invalidTrip'))
    .default(''),

  // Single-line fields: line breaks and tabs are collapsed, so a name can never fake
  // extra lines in the notification e-mail.
  name: z
    .string()
    .transform(singleLine)
    .pipe(z.string().min(2, key('required')).max(120, key('tooLong'))),
  phone: z
    .string()
    .transform(singleLine)
    .pipe(
      z
        .string()
        .min(1, key('required'))
        .refine((value) => PHONE_PATTERN.test(value) && value.replace(/\D/g, '').length >= 6, key('invalidPhone')),
    ),
  email: z
    .string()
    .trim()
    .max(254, key('tooLong'))
    .refine((value) => value === '' || z.string().email().safeParse(value).success, key('invalidEmail'))
    .default(''),
  travellers: z.coerce
    .number({ error: key('invalidTravellers') })
    .int(key('invalidTravellers'))
    .min(1, key('invalidTravellers'))
    .max(MAX_TRAVELLERS, key('invalidTravellers')),
  preferredDate: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (DATE_PATTERN.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())),
      key('invalidDate'),
    )
    .default(''),
  message: z.string().trim().max(2000, key('tooLong')).default(''),
  consent: z.literal(true, { error: key('consentRequired') }),
  locale: z.enum(LOCALES).default('de'),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;

/** Admin edits: the workflow state and an internal note. Customer data is never rewritten. */
export const updateReservationSchema = z
  .object({
    status: z.enum(RESERVATION_STATUSES, { error: 'Choose a status' }).optional(),
    adminNote: z.string().trim().max(2000, 'The note must be 2000 characters or fewer').optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export type UpdateReservationInput = z.infer<typeof updateReservationSchema>;

export const reservationQuerySchema = z.object({
  status: z.enum(RESERVATION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
