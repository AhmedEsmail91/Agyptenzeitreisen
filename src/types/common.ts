import type { Locale } from '@/i18n/routing';

/**
 * Every translatable content field in the database uses this shape: German (the
 * primary language) and English. Documents written before the German relaunch may
 * still carry a legacy `ar` key in MongoDB; repositories never read it, and
 * `scripts/migrate-to-german.mjs` backs it up. See CLAUDE.md §8.
 */
export type Localized = { de: string; en: string };

export type LocalizedList = { de: string[]; en: string[] };

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export type { Locale };
