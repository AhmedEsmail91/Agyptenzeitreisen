import type { Metadata } from 'next';

import { getPathname, type AppHref } from '@/i18n/navigation';
import { LOCALES, routing, type Locale } from '@/i18n/routing';

/** The visible, locale-prefixed path of a route, e.g. `/de/reisen/nil-kreuzfahrt`. */
export function localizedPath(href: AppHref, locale: Locale): string {
  return getPathname({ href, locale });
}

/**
 * Canonical URL plus `hreflang` alternates for a route.
 *
 * Every public page needs both: the canonical so the two languages aren't treated
 * as duplicates, and the alternates so a search engine can offer the right one.
 * Because German and English URLs differ (`/de/reisen` vs `/en/trips`), the
 * alternates are resolved per locale rather than by swapping the prefix.
 * `x-default` points at German, the default locale. Relative URLs are resolved
 * against `metadataBase` (set from `NEXT_PUBLIC_APP_URL` in the locale layout).
 */
export function buildAlternates(href: AppHref, locale: Locale): Metadata['alternates'] {
  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((entry) => [entry, localizedPath(href, entry)]),
  );
  languages['x-default'] = localizedPath(href, routing.defaultLocale);

  return { canonical: localizedPath(href, locale), languages };
}
