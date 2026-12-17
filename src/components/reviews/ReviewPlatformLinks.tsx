import { getTranslations } from 'next-intl/server';

import { Icon } from '@/components/ui/Icon';
import type { Locale } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';
import type { ReviewPlatform } from '@/modules/settings/review-platforms';
import Image from 'next/image';

/**
 * Official, unmodified logos from each platform's brand kit (public/brand/partners).
 * A platform without an entry keeps the neutral star icon.
 */
const PLATFORM_LOGO: Partial<Record<ReviewPlatform, { src: string; width: number; height: number }>> = {
  tripadvisor: { src: '/brand/partners/tripadvisor.svg', width: 512, height:112 },
  holidaycheck: { src: '/brand/partners/holidaycheck.svg', width: 512, height: 112 },
};
export type VisibleReviewPlatform = { platform: ReviewPlatform; name: string; url: string };

/**
 * Links to the company's real profiles on Tripadvisor and HolidayCheck.
 *
 * Only what the admin enabled *and* configured with a valid URL reaches this
 * component (`getVisibleReviewPlatforms`), so there is never a dead link. No rating,
 * star count or quote is ever shown here — the visitor reads the reviews on the
 * platform itself.
 *
 * The platforms are named in plain text rather than with their logos: the official
 * marks are trademarks with their own usage rules, and a clearly written name is
 * just as recognisable and needs no licence. External links open in a new tab with
 * `rel="noopener noreferrer"`, and say so for screen-reader users.
 */
export async function ReviewPlatformLinks({
  platforms,
  locale,
  variant = 'cards',
  ctaKey = 'home.reviews.cta',
}: {
  platforms: VisibleReviewPlatform[];
  locale: Locale;
  variant?: 'cards' | 'list';
  ctaKey?: 'home.reviews.cta';
}) {
  if (platforms.length === 0) return null;

  const [t, tLinks] = await Promise.all([
    getTranslations({ locale }),
    getTranslations({ locale, namespace: 'reviewPlatforms' }),
  ]);

  return (
    <ul className={cn(variant === 'cards' ? 'grid gap-4 sm:grid-cols-2' : 'flex flex-col gap-3')}>
      {platforms.map(({ platform, name, url }) => (
        <li key={platform}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${tLinks('linkLabel', { platform: name })} ${tLinks('opensInNewTab')}`}
            className={cn(
              'group flex items-center gap-4 rounded-lg border-2 border-sand bg-surface text-secondary transition-colors duration-150 hover:border-secondary',
              variant === 'cards' ? 'p-5' : 'min-h-12 px-4 py-2',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'relative flex shrink-0 items-center justify-center p-0 overflow-hidden bg-surface h-11 w-14',
                
              )}
            >
            {PLATFORM_LOGO[platform] ? (
              <Image
                src={PLATFORM_LOGO[platform].src}
                width={PLATFORM_LOGO[platform].width}
                height={PLATFORM_LOGO[platform].height}
                alt=""
                aria-hidden
                unoptimized
                className={cn('w-auto shrink-0', variant === 'cards' ? 'h-8' : 'h-6')}
              />
            ) : (
              <span
                aria-hidden
                className={cn(
                  'flex shrink-0 items-center justify-center rounded-full bg-surface-warm text-primary-dark',
                  variant === 'cards' ? 'size-12' : 'size-9',
                )}
              >
                <Icon name="star" size={variant === 'cards' ? 24 : 18} />
              </span>
            )}
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn('block font-bold', variant === 'cards' ? 'text-h3' : 'text-body')}>{name}</span>
              {variant === 'cards' ? (
                <span className="block text-body-sm text-ink-soft">{t(ctaKey, { platform: name })}</span>
              ) : null}
            </span>

            <Icon name="external" size={20} className="shrink-0 text-ink-soft group-hover:text-secondary" />
          </a>
        </li>
      ))}
    </ul>
  );
}
