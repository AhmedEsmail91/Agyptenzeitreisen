import { z } from 'zod';

import { ISO_WEEKDAYS, RESERVATION_MODES, TIME_PATTERN, isValidTimeZone, parseTime } from './reservation-availability';
import { REVIEW_PLATFORMS, checkReviewPlatformUrl, type ReviewPlatform } from './review-platforms';

/** Defaulted at the object level so an omitted section means "empty", not invalid. */
const localized = (max: number) =>
  z
    .object({
      de: z.string().trim().max(max).default(''),
      en: z.string().trim().max(max).default(''),
    })
    .default({ de: '', en: '' });

/** Digits, spaces, +, - and parentheses. Normalised to digits before use. */
const phone = z
  .string()
  .trim()
  .max(32, 'That number is too long')
  .refine((value) => value === '' || /^[+\d][\d\s()-]{5,}$/.test(value), 'Enter a valid phone number')
  .default('');

/* -------------------------------------------------------------------------- *
 * Reservation availability
 * -------------------------------------------------------------------------- */

export const reservationSettingsSchema = z
  .object({
    mode: z.enum(RESERVATION_MODES, { error: 'Choose an availability mode' }),
    days: z
      .array(z.number().int().min(1, 'Unknown weekday').max(ISO_WEEKDAYS.length, 'Unknown weekday'))
      .max(ISO_WEEKDAYS.length)
      .transform((days) => [...new Set(days)].sort((a, b) => a - b)),
    startTime: z.string().trim().regex(TIME_PATTERN, 'Use the format HH:MM, e.g. 09:00'),
    endTime: z.string().trim().regex(TIME_PATTERN, 'Use the format HH:MM, e.g. 18:00'),
    timezone: z
      .string()
      .trim()
      .max(64)
      .refine((value) => value === '' || isValidTimeZone(value), 'Choose a valid timezone, e.g. Europe/Berlin')
      .default(''),
    unavailableMessage: localized(500),
  })
  .superRefine((value, ctx) => {
    // The hours and days are only binding in scheduled mode, but a schedule that is
    // saved while another mode is active must still be usable when switched to.
    const start = parseTime(value.startTime);
    const end = parseTime(value.endTime);

    if (start !== null && end !== null && end <= start) {
      ctx.addIssue({
        code: 'custom',
        path: ['endTime'],
        message: 'The end time must be later than the start time (overnight hours are not supported)',
      });
    }

    if (value.mode === 'SCHEDULED' && value.days.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['days'],
        message: 'Choose at least one day on which reservations are accepted',
      });
    }
  });

/* -------------------------------------------------------------------------- *
 * Review platforms
 * -------------------------------------------------------------------------- */

const URL_PROBLEM_MESSAGE = {
  invalid: 'Enter a full profile URL, e.g. https://www.tripadvisor.de/…',
  notHttps: 'The link must start with https://',
  wrongDomain: 'This link does not point to the platform’s own website',
} as const;

const reviewPlatformEntry = (platform: ReviewPlatform) =>
  z
    .object({
      enabled: z.boolean().default(false),
      url: z.string().trim().max(500, 'That URL is too long').default(''),
    })
    .superRefine((value, ctx) => {
      if (value.url) {
        const problem = checkReviewPlatformUrl(platform, value.url);
        if (problem) ctx.addIssue({ code: 'custom', path: ['url'], message: URL_PROBLEM_MESSAGE[problem] });
      } else if (value.enabled) {
        ctx.addIssue({
          code: 'custom',
          path: ['url'],
          message: 'Enter the profile URL, or switch the platform off',
        });
      }
    });

export const reviewPlatformsSchema = z.object(
  Object.fromEntries(REVIEW_PLATFORMS.map((platform) => [platform, reviewPlatformEntry(platform)])) as Record<
    ReviewPlatform,
    ReturnType<typeof reviewPlatformEntry>
  >,
);

/* -------------------------------------------------------------------------- *
 * The settings document
 * -------------------------------------------------------------------------- */

/**
 * `PUT` semantics for the original fields: the payload replaces the stored values,
 * so every field defaults to empty rather than being required. An omitted field
 * means "clear it", which is what the settings form submits when a box is left blank.
 *
 * The two newer *sections* — `reservation` and `reviewPlatforms` — are optional and
 * have no default: a client that doesn't send them (an older form, a script) leaves
 * them untouched instead of silently resetting the reservation schedule.
 */
export const updateSettingsSchema = z.object({
  companyName: localized(120),
  tagline: localized(200),
  about: localized(3000),

  whatsappNumber: phone,
  whatsappMessage: localized(300),

  contactPhone: phone,
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .refine(
      (value) => value === '' || z.string().email().safeParse(value).success,
      'Enter a valid email address',
    )
    .default(''),
  address: localized(300),
  workingHours: localized(200),
  mapUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) => value === '' || /^https?:\/\//.test(value),
      'Enter a full URL starting with https://',
    )
    .default(''),

  seoTitle: localized(120),
  seoDescription: localized(300),

  reservation: reservationSettingsSchema.optional(),
  reviewPlatforms: reviewPlatformsSchema.optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
