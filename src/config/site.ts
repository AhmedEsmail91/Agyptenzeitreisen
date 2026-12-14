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
  /** File for light backgrounds. */
  src: string;
  /** The same artwork recoloured for navy backgrounds. */
  srcOnDark: string;
  /** Intrinsic size of the file; the box keeps this ratio and is never stretched. */
  width: number;
  height: number;
};

export type BrandLogo = {
  /** The eyes and the ankh alone, set beside the company name in type (header, menus). */
  mark: LogoAsset;
  /** The full logo with the lettering, where it is shown large enough to read. */
  full: LogoAsset;
  /** The same lockup with smaller symbols and relatively larger lettering, for the header. */
  compact: LogoAsset;
  /** A PNG of the full logo, for consumers that need a raster image (structured data, e-mail). */
  raster: string;
};

export const SITE = {
  /** Fallback only. The live value comes from SiteSettings.companyName. */
  name: 'Agyptenzeitreisen',
  /**
   * The brand logo, or `null` to use the built-in placeholder pictogram. Every
   * header, footer, login and JSON-LD usage reads it from here. Files and their
   * colours: public/brand/README.md.
   */
  logo: {
    mark: {
      src: '/brand/agyptenzeitreisen-mark.svg',
      srcOnDark: '/brand/agyptenzeitreisen-mark-light.svg',
      width: 487,
      height: 158,
    },
    full: {
      src: '/brand/agyptenzeitreisen-logo.svg',
      srcOnDark: '/brand/agyptenzeitreisen-logo-light.svg',
      width: 504,
      height: 225,
    },
    compact: {
      src: '/brand/agyptenzeitreisen-logo-compact.svg',
      srcOnDark: '/brand/agyptenzeitreisen-logo-compact-light.svg',
      width: 501,
      height: 168,
    },
    raster: '/brand/agyptenzeitreisen-logo.png',
  } as BrandLogo | null,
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
