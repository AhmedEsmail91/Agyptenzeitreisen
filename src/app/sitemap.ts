import type { MetadataRoute } from 'next';

import { APP_URL } from '@/config/site';
import type { AppHref } from '@/i18n/navigation';
import { LOCALES, routing } from '@/i18n/routing';
import { localizedPath } from '@/lib/seo/metadata';
import { listPublishedTrips } from '@/modules/trips/trip.service';

const STATIC_ROUTES: AppHref[] = ['/', '/trips', '/previous-trips', '/about', '/contact', '/enquiry'];

/**
 * Both languages for every page, each under its own localized URL (`/de/reisen`,
 * `/en/trips`) and cross-linked with `hreflang` alternates so a search engine can
 * serve the right language rather than guessing.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  const absolute = (href: AppHref, locale: (typeof LOCALES)[number]) =>
    `${APP_URL}${localizedPath(href, locale)}`;

  const alternatesFor = (href: AppHref) => ({
    languages: {
      ...Object.fromEntries(LOCALES.map((locale) => [locale, absolute(href, locale)])),
      'x-default': absolute(href, routing.defaultLocale),
    },
  });

  for (const href of STATIC_ROUTES) {
    for (const locale of LOCALES) {
      entries.push({
        url: absolute(href, locale),
        lastModified: new Date(),
        changeFrequency: href === '/' ? 'daily' : 'weekly',
        priority: href === '/' ? 1 : 0.8,
        alternates: alternatesFor(href),
      });
    }
  }

  /*
   * A database outage must not fail the whole sitemap — the static pages are still
   * worth serving, so trips are added on a best-effort basis.
   */
  try {
    const trips = await listPublishedTrips({ pageSize: 500, sortBy: 'startDate', sortDirection: 'desc' });

    for (const trip of trips) {
      const href: AppHref = { pathname: '/trips/[slug]', params: { slug: trip.slug } };

      for (const locale of LOCALES) {
        entries.push({
          url: absolute(href, locale),
          lastModified: new Date(trip.updatedAt),
          changeFrequency: 'weekly',
          priority: trip.featured ? 0.9 : 0.7,
          alternates: alternatesFor(href),
        });
      }
    }
  } catch (error) {
    console.error('[sitemap] could not load trips; serving static entries only', error);
  }

  return entries;
}

export const dynamic = 'force-dynamic';
