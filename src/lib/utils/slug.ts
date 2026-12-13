/**
 * Slug generation.
 *
 * One Latin, kebab-case slug per trip, shared by both locales (CLAUDE.md §10).
 * German umlauts and ß are spelled out the way Germans write them in URLs
 * (ä → ae, ß → ss) rather than stripped (ä → a), so "Nilkreuzfahrt für Genießer"
 * becomes `nilkreuzfahrt-fuer-geniesser`, which reads correctly.
 */

const GERMAN_TRANSLITERATION: Record<string, string> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  Ä: 'Ae',
  Ö: 'Oe',
  Ü: 'Ue',
  ß: 'ss',
  ẞ: 'Ss',
};

export function slugify(input: string): string {
  const transliterated = input
    .split('')
    .map((char) => GERMAN_TRANSLITERATION[char] ?? char)
    .join('')
    .normalize('NFKD');

  return (
    transliterated
      .toLowerCase()
      // Strip combining marks left by NFKD on other Latin text (é → e).
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)
      .replace(/-+$/g, '')
  );
}

/**
 * Builds a slug from whichever title is available, preferring German — the primary
 * language, and the one the German URLs are read in.
 */
export function slugFromTitle(title: { de?: string; en?: string }): string {
  const fromGerman = title.de ? slugify(title.de) : '';
  if (fromGerman) return fromGerman;

  return title.en ? slugify(title.en) : '';
}

/** Appends `-2`, `-3`, … when a slug is taken. */
export function nextSlugCandidate(base: string, attempt: number): string {
  return attempt <= 1 ? base : `${base}-${attempt}`;
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
