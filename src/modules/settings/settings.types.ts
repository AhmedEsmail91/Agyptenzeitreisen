import type { Localized } from '@/types/common';
import type { ReservationMode } from './reservation-availability';
import type { ReviewPlatformSettings } from './review-platforms';

export { RESERVATION_MODES, ISO_WEEKDAYS, type ReservationMode } from './reservation-availability';
export {
  REVIEW_PLATFORMS,
  REVIEW_PLATFORM_NAME,
  type ReviewPlatform,
  type ReviewPlatformSettings,
} from './review-platforms';

/**
 * When the website accepts reservation requests. Settings → Reservations.
 * Controls request intake only — never a trip's dates or seats.
 */
export type ReservationSettings = {
  mode: ReservationMode;
  /** ISO weekdays (1 = Monday … 7 = Sunday). Used in `SCHEDULED` mode. */
  days: number[];
  /** `HH:mm`, inclusive. */
  startTime: string;
  /** `HH:mm`, exclusive; later than `startTime`. */
  endTime: string;
  /**
   * IANA business timezone the hours are read in. Empty means "use the deployment's
   * `SITE_TIMEZONE`", which is what existing installations get without a migration.
   */
  timezone: string;
  /** Optional custom text shown when requests are not accepted. Empty = built-in copy. */
  unavailableMessage: Localized;
};

/**
 * Everything the business can change without a deploy. Nothing in this shape may be
 * hard-coded in a component. CLAUDE.md §24.
 */
export type SiteSettings = {
  id: string;

  companyName: Localized;
  tagline: Localized;
  about: Localized;

  whatsappNumber: string;
  /** Prefilled WhatsApp text; the trip page appends the trip name. */
  whatsappMessage: Localized;

  contactPhone: string;
  contactEmail: string;
  /**
   * Where new reservation requests are e-mailed. Internal, never shown on the site.
   * Empty: the contact e-mail, then the mailer's own address (CLAUDE.md §31).
   */
  notificationEmail: string;
  address: Localized;
  workingHours: Localized;

  /** Optional Google Maps place URL shown on the contact page. */
  mapUrl: string;

  seoTitle: Localized;
  seoDescription: Localized;

  reservation: ReservationSettings;
  reviewPlatforms: ReviewPlatformSettings;

  updatedAt: string;
};

export const DEFAULT_RESERVATION_SETTINGS: ReservationSettings = {
  // "Always open" is the default: nothing changes for a site that never visits the
  // new settings section.
  mode: 'ALWAYS_OPEN',
  days: [1, 2, 3, 4, 5],
  startTime: '09:00',
  endTime: '18:00',
  timezone: '',
  unavailableMessage: { de: '', en: '' },
};

export const DEFAULT_REVIEW_PLATFORMS: ReviewPlatformSettings = {
  tripadvisor: { enabled: false, url: '' },
  holidaycheck: { enabled: false, url: '' },
};

/** Rendered before an admin has ever saved settings, so the site is never blank. */
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  companyName: { de: 'Agyptenzeitreisen', en: 'Agyptenzeitreisen' },
  tagline: { de: 'Ägypten entdecken – persönlich und entspannt', en: 'Discover Egypt – personal and relaxed' },
  about: { de: '', en: '' },

  whatsappNumber: '',
  whatsappMessage: { de: '', en: '' },

  contactPhone: '',
  contactEmail: '',
  notificationEmail: '',
  address: { de: '', en: '' },
  workingHours: { de: '', en: '' },
  mapUrl: '',

  seoTitle: { de: '', en: '' },
  seoDescription: { de: '', en: '' },

  reservation: DEFAULT_RESERVATION_SETTINGS,
  reviewPlatforms: DEFAULT_REVIEW_PLATFORMS,

  updatedAt: new Date(0).toISOString(),
};
