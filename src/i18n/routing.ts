import { defineRouting } from 'next-intl/routing';

/**
 * Public site languages. German is the primary language and the default; English is
 * secondary. Arabic was removed as a public language in the German relaunch — old
 * `/ar/*` URLs are permanently redirected to German in `next.config.ts`.
 */
export const LOCALES = ['de', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'de';

/** Text direction per locale. The locale layout is the only place this is applied. */
export const LOCALE_DIRECTION: Record<Locale, 'rtl' | 'ltr'> = {
  de: 'ltr',
  en: 'ltr',
};

/** BCP-47 tags used for `Intl` formatting and Open Graph locales. */
export const LOCALE_TAG: Record<Locale, string> = {
  de: 'de-DE',
  en: 'en-GB',
};

export const LOCALE_LABEL: Record<Locale, string> = {
  de: 'Deutsch',
  en: 'English',
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/**
 * Localized pathnames. The keys are the *internal* routes (the folder names under
 * `src/app/[locale]`); the values are what a visitor sees in the address bar.
 *
 * German gets German, search-friendly URLs (`/de/reisen/…`); English keeps the paths
 * it always had (`/en/trips/…`), so existing English links and rankings survive.
 * Always link with these keys (`<Link href="/trips">`), never with a literal URL.
 */
export const PATHNAMES = {
  '/': '/',
  '/trips': { de: '/reisen', en: '/trips' },
  '/trips/[slug]': { de: '/reisen/[slug]', en: '/trips/[slug]' },
  '/trips/[slug]/enquiry': { de: '/reisen/[slug]/anfrage', en: '/trips/[slug]/enquiry' },
  '/previous-trips': { de: '/vergangene-reisen', en: '/previous-trips' },
  '/about': { de: '/ueber-uns', en: '/about' },
  '/contact': { de: '/kontakt', en: '/contact' },
  '/enquiry': { de: '/anfrage', en: '/enquiry' },
} as const;

export type AppPathname = keyof typeof PATHNAMES;

/** Pathnames without dynamic segments — the only ones a plain string `href` may use. */
export type StaticPathname = Exclude<AppPathname, `${string}[${string}`>;

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  /**
   * Always prefix, including the default locale. One canonical URL shape for every
   * page keeps `hreflang`, the sitemap and the locale switcher unambiguous.
   * `/` redirects to `/de`.
   */
  localePrefix: 'always',
  /** German is always served at the root, whatever the browser's language. */
  localeDetection: false,
  pathnames: PATHNAMES,
});
