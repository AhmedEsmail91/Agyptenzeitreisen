/**
 * Preferred sizes for trip photographs.
 *
 * Every public frame a trip photo appears in is landscape: cards and the trip header
 * crop to 3:2, the full-width galleries to a wide band. A landscape 3:2 photo of
 * 2400×1600 fills all of them sharply on large screens without being needlessly
 * heavy (`next/image` serves smaller variants to smaller screens).
 *
 * Pure and import-free so the upload service (hard minimum), the admin image manager
 * (advice per photo) and the unit tests share one definition. CLAUDE.md §15, §21.
 */

/** The size staff are asked to upload. */
export const RECOMMENDED_IMAGE_SIZE = { width: 2400, height: 1600 } as const;

/**
 * Below this an upload is refused: the photo would look blurred on a card already.
 * Measured on the long and the short side, so a portrait photo is not refused for
 * its orientation alone (it is warned about instead).
 */
export const MINIMUM_IMAGE_SIZE = { long: 1200, short: 800 } as const;

/** Narrower than this, a photo looks soft in the full-width galleries. */
export const SHARP_GALLERY_WIDTH = 1920;

/** Landscape ratios within this range crop gently to 3:2 and to the gallery band. */
const COMFORTABLE_RATIO = { min: 1.25, max: 1.9 } as const;

export type ImageSizeAdvice = 'PORTRAIT' | 'UNUSUAL_RATIO' | 'LOW_RESOLUTION';

/** Whether an image is large enough to be accepted at all. */
export function meetsMinimumImageSize(width: number, height: number): boolean {
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  return long >= MINIMUM_IMAGE_SIZE.long && short >= MINIMUM_IMAGE_SIZE.short;
}

/**
 * Advice for an accepted image, most important first. An empty list means the photo
 * suits every frame on the site.
 */
export function assessImageSize(width: number, height: number): ImageSizeAdvice[] {
  if (!(width > 0) || !(height > 0)) return [];

  const advice: ImageSizeAdvice[] = [];
  const ratio = width / height;

  if (ratio < 1) advice.push('PORTRAIT');
  else if (ratio < COMFORTABLE_RATIO.min || ratio > COMFORTABLE_RATIO.max) advice.push('UNUSUAL_RATIO');

  if (width < SHARP_GALLERY_WIDTH) advice.push('LOW_RESOLUTION');

  return advice;
}
