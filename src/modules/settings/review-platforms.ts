/**
 * External review platforms (Tripadvisor, HolidayCheck).
 *
 * These are managed *links* to the company's real profiles — nothing more. The site
 * never shows ratings, review counts or testimonials of its own making.
 *
 * Import-free so the URL rule can be unit-tested directly
 * (tests/review-platforms.test.ts).
 */

export const REVIEW_PLATFORMS = ['tripadvisor', 'holidaycheck'] as const;
export type ReviewPlatform = (typeof REVIEW_PLATFORMS)[number];

export const REVIEW_PLATFORM_NAME: Record<ReviewPlatform, string> = {
  tripadvisor: 'Tripadvisor',
  holidaycheck: 'HolidayCheck',
};

/**
 * Accepted hosts per platform: the platform's own domain under any country TLD
 * (`tripadvisor.de`, `tripadvisor.co.uk`, `www.holidaycheck.at`, …). A profile link
 * that points anywhere else is refused, so a typo or a pasted phishing URL can never
 * be published under the platform's name.
 */
const PLATFORM_HOST: Record<ReviewPlatform, RegExp> = {
  tripadvisor: /^(?:[a-z0-9-]+\.)*tripadvisor\.(?:[a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})$/,
  holidaycheck: /^(?:[a-z0-9-]+\.)*holidaycheck\.(?:[a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})$/,
};

export type ReviewUrlProblem = 'invalid' | 'notHttps' | 'wrongDomain';

/** `null` when the URL is acceptable for that platform. */
export function checkReviewPlatformUrl(platform: ReviewPlatform, value: string): ReviewUrlProblem | null {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return 'invalid';
  }

  if (parsed.protocol !== 'https:') return 'notHttps';
  // Credentials in a link are never legitimate here and can disguise the real host.
  if (parsed.username || parsed.password) return 'invalid';
  if (!PLATFORM_HOST[platform].test(parsed.hostname.toLowerCase())) return 'wrongDomain';

  return null;
}

export type ReviewPlatformSetting = { enabled: boolean; url: string };
export type ReviewPlatformSettings = Record<ReviewPlatform, ReviewPlatformSetting>;

/**
 * What the public site may render: enabled, configured and valid — in that order of
 * checks. A disabled platform or one without a usable URL simply doesn't appear,
 * so there is never a dead or empty link.
 */
export function visibleReviewPlatforms(
  settings: ReviewPlatformSettings,
): { platform: ReviewPlatform; name: string; url: string }[] {
  return REVIEW_PLATFORMS.flatMap((platform) => {
    const entry = settings[platform];
    if (!entry?.enabled || !entry.url) return [];
    if (checkReviewPlatformUrl(platform, entry.url) !== null) return [];
    return [{ platform, name: REVIEW_PLATFORM_NAME[platform], url: entry.url }];
  });
}
