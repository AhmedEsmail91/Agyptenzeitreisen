import { cookies } from 'next/headers';

import { isLocale, type Locale } from './routing';

/**
 * The admin dashboard is not locale-prefixed (CLAUDE.md §10) — staff toggle its
 * language from a cookie instead of a URL segment. It uses the same two languages as
 * the public site and the same default, German. A cookie left over from the old
 * Arabic dashboard (`ar`) is no longer a valid locale and falls back to German.
 */
export const ADMIN_LOCALE_COOKIE = 'tft_admin_locale';
export const DEFAULT_ADMIN_LOCALE: Locale = 'de';

export async function getAdminLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(ADMIN_LOCALE_COOKIE)?.value;
  return value && isLocale(value) ? value : DEFAULT_ADMIN_LOCALE;
}
