/**
 * Static, non-business configuration.
 *
 * Anything the company might want to change without a deploy — WhatsApp number,
 * social URLs, contact details, company name, reservation hours, review links —
 * belongs in `SiteSettings` in the database, not here. See CLAUDE.md §24.
 *
 * Safe to import from Client Components: it contains no secrets.
 */

export type LogoAsset = {
  src: string;
  /** Intrinsic size of the file; the box keeps this ratio and is never stretched. */
  width: number;
  height: number;
};

export const SITE = {
  /** Fallback only. The live value comes from SiteSettings.companyName. */
  name: 'Agyptenzeitreisen',
  /**
   * The brand logo image, or `null` to use the built-in wordmark (a pyramid
   * pictogram beside the company name).
   *
   * It is `null` because the only logo file in the repository,
   * `public/brand/logo.png`, is the previous brand's ("Twin for Travel") badge and
   * must not be shown under the Agyptenzeitreisen name. When an Agyptenzeitreisen
   * logo exists, put it in `public/brand/` and point this at it — every header,
   * footer, login and JSON-LD usage reads it from here. See public/brand/README.md.
   */
  logo: null as LogoAsset | null,
  ogImage: '/brand/og-image.png',
} as const;

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ?? 'https://aegyptenreisen.techengineers.dev';

/**
 * Name of the admin session cookie. Referenced by middleware and the auth module.
 * Kept from the original release so a rename never signs every admin out.
 */
export const SESSION_COOKIE = 'tft_session';

/** How long an admin session stays valid. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
