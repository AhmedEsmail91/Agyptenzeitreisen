import { createNavigation } from 'next-intl/navigation';

import { routing } from './routing';

/**
 * Locale-aware replacements for `next/link` and the navigation hooks.
 * Always import `Link`, `redirect`, `usePathname` and `useRouter` from here on the
 * public site: they translate the internal route keys of `PATHNAMES` into the
 * visitor's language (`/trips` → `/de/reisen`) and add the locale prefix.
 *
 * Dynamic routes take an object: `{ pathname: '/trips/[slug]', params: { slug } }`.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);

/** Any `href` the localized `Link` accepts. */
export type AppHref = Parameters<typeof getPathname>[0]['href'];
