import type { Metadata } from 'next';

import { CANONICAL_ORIGIN } from '@/config/site';
import { getPathname, type AppHref } from '@/i18n/navigation';
import { LOCALES, routing, type Locale } from '@/i18n/routing';

/** The visible path of a route: `/reisen/nil-kreuzfahrt` (German), `/en/trips/nil-kreuzfahrt`. */
export function localizedPath(href: AppHref, locale: Locale): string {
  return getPathname({ href, locale });
}

/** An absolute URL on the official production domain for a site path (`/sitemap.xml`). */
export function absoluteUrl(path: string): string {
  return `${CANONICAL_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * The canonical, absolute URL of a route in one language, e.g.
 * `https://agyptenzeitreisen.de/reisen/nil-kreuzfahrt`. The single builder used by
 * canonical tags, hreflang alternates, the sitemap and JSON-LD.
 */
export function canonicalUrl(href: AppHref, locale: Locale): string {
  return absoluteUrl(localizedPath(href, locale));
}

/**
 * Canonical URL plus `hreflang` alternates for a route.
 *
 * Every public page needs both: the canonical so the two languages aren't treated
 * as duplicates, and the alternates so a search engine can offer the right one.
 * Because German and English URLs differ (`/reisen` vs `/en/trips`), the
 * alternates are resolved per locale rather than by swapping the prefix.
 * `x-default` points at German, the default locale. All URLs are absolute on the official
 * production domain (`CANONICAL_ORIGIN`), never the deployment's own address.
 */
export function buildAlternates(href: AppHref, locale: Locale): Metadata['alternates'] {
  return { canonical: canonicalUrl(href, locale), languages: hreflangAlternates(href) };
}

/** `hreflang` → URL for every language plus `x-default` (German). Shared with the sitemap. */
export function hreflangAlternates(href: AppHref): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((entry) => [entry, canonicalUrl(href, entry)]),
  );
  languages['x-default'] = canonicalUrl(href, routing.defaultLocale);
  return languages;
}
