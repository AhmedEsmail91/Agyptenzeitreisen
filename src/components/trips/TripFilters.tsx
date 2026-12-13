'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Link, usePathname } from '@/i18n/navigation';
import type { StaticPathname } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';
import {
  TRIP_FILTERS,
  type TripFilter,
} from './trip-filters.constants';
/**
 * Filters as links rather than buttons.
 *
 * The filter is part of the URL, so a filtered listing can be shared, bookmarked
 * and reached by the back button — and it keeps working without JavaScript.
 */
export function TripFilters({ active }: { active: TripFilter }) {
  const t = useTranslations('trips.filters');
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The listing pages are static routes, so the route key is always a plain pathname.
  const listing = pathname as StaticPathname;

  const hrefFor = (filter: TripFilter) => {
    const query = Object.fromEntries(searchParams.entries());
    delete query.page;
    if (filter === 'all') delete query.filter;
    else query.filter = filter;

    return { pathname: listing, query };
  };

  return (
    <nav aria-label={t('label')} className="u-scroll-x -mx-1 flex gap-2 px-1 pb-1">
      {TRIP_FILTERS.map((filter) => {
        const isActive = filter === active;

        return (
          <Link
            key={filter}
            href={hrefFor(filter)}
            scroll={false}
            aria-current={isActive ? 'true' : undefined}
            className={cn(
              'flex min-h-12 shrink-0 items-center rounded-md border-2 px-5 text-body font-semibold transition-colors duration-150',
              isActive
                ? 'border-secondary bg-secondary text-white'
                : 'border-sand bg-surface text-secondary hover:border-secondary',
            )}
          >
            {t(filter)}
          </Link>
        );
      })}
    </nav>
  );
}
