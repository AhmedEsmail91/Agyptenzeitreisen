import type { Locale } from '@/i18n/routing';
import type { Localized, LocalizedList } from '@/types/common';

/** The other public language — the fallback when the requested one is empty. */
function otherLocale(locale: Locale): Locale {
  return locale === 'de' ? 'en' : 'de';
}

/**
 * Resolves a bilingual field for the current locale.
 *
 * Falls back to the other language when the requested one is empty. A trip whose
 * German description hasn't been written yet should show the English one, not a
 * blank section — the content is the point, the language is the preference. This is
 * also what keeps content migrated from the Arabic/English site visible in German
 * until staff add the German text.
 */
export function pickLocale(value: Localized | undefined | null, locale: Locale): string {
  if (!value) return '';

  const preferred = value[locale]?.trim();
  if (preferred) return preferred;

  return value[otherLocale(locale)]?.trim() ?? '';
}

export function pickLocaleList(
  value: LocalizedList | undefined | null,
  locale: Locale,
): string[] {
  if (!value) return [];

  const preferred = value[locale]?.filter((entry) => entry.trim().length > 0) ?? [];
  if (preferred.length > 0) return preferred;

  return value[otherLocale(locale)]?.filter((entry) => entry.trim().length > 0) ?? [];
}

export function emptyLocalized(): Localized {
  return { de: '', en: '' };
}

export function emptyLocalizedList(): LocalizedList {
  return { de: [], en: [] };
}

/** True when neither language has content — used to hide empty detail sections. */
export function isLocalizedEmpty(value: Localized | undefined | null): boolean {
  return !value?.de?.trim() && !value?.en?.trim();
}

export function isLocalizedListEmpty(value: LocalizedList | undefined | null): boolean {
  return (value?.de?.length ?? 0) === 0 && (value?.en?.length ?? 0) === 0;
}

/** Normalises a stored bilingual value into the domain shape. Repositories use this. */
export function toLocalized(value: { de?: string; en?: string } | null | undefined): Localized {
  return { de: value?.de ?? '', en: value?.en ?? '' };
}

export function toLocalizedList(
  value: { de?: string[]; en?: string[] } | null | undefined,
): LocalizedList {
  return { de: value?.de ?? [], en: value?.en ?? [] };
}
