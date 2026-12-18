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
      width: 575,
      height: 185,
    },
    full: {
      src: '/brand/agyptenzeitreisen-logo.svg',
      srcOnDark: '/brand/agyptenzeitreisen-logo-light.svg',
      width: 575,
      height: 254,
    },
    compact: {
      src: '/brand/agyptenzeitreisen-logo-compact.svg',
      srcOnDark: '/brand/agyptenzeitreisen-logo-compact-light.svg',
      width: 564,
      height: 201,
    },
    raster: '/brand/agyptenzeitreisen-logo.png',
  } as BrandLogo | null,
  ogImage: '/brand/og-image.png',
} as const;

/**
 * The website's one public, canonical origin — the official production domain.
 *
 * Every URL meant for search engines and link previews is built from this and
 * nothing else: canonical tags, `hreflang` alternates, Open Graph, JSON-LD,
 * sitemap.xml and robots.txt (via `canonicalUrl()` / `absoluteUrl()` in
 * `src/lib/seo/metadata.ts`). It is deliberately *not* read from the environment: a
 * deployment's own address (a Vercel preview, an old domain, localhost) must never
 * become the canonical one. Change the domain here, in one place. CLAUDE.md §34.
 */
export const CANONICAL_ORIGIN = 'https://agyptenzeitreisen.de';

/**
 * The address this deployment is reached at — *not* for SEO.
 *
 * Used where the running server needs its own origin: the same-origin (CSRF) check
 * accepts it for proxied deployments. Set `NEXT_PUBLIC_APP_URL` per deployment; when
 * it is unset the production domain is assumed.
 */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || CANONICAL_ORIGIN;

/**
 * Name of the admin session cookie. Referenced by middleware and the auth module.
 * Kept from the original release so a rename never signs every admin out.
 */
export const SESSION_COOKIE = 'tft_session';

/** How long an admin session stays valid. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
