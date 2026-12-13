import { getTranslations } from 'next-intl/server';

import { ReviewPlatformLinks, type VisibleReviewPlatform } from '@/components/reviews/ReviewPlatformLinks';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { Locale } from '@/i18n/routing';

/**
 * The homepage trust section: where to read independent guest reviews.
 *
 * Renders nothing when no review platform is enabled and configured — a heading
 * with nothing under it would undermine trust rather than build it. No ratings,
 * counts or testimonials are invented here; the links lead to the real profiles.
 */
export async function ReviewsSection({
  locale,
  platforms,
}: {
  locale: Locale;
  platforms: VisibleReviewPlatform[];
}) {
  if (platforms.length === 0) return null;

  const t = await getTranslations({ locale, namespace: 'home.reviews' });

  return (
    <section className="border-t border-sand bg-surface-sunk py-16 sm:py-20">
      <Container size="narrow">
        <SectionHeading eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')} align="center" />
        <div className="mt-10">
          <ReviewPlatformLinks platforms={platforms} locale={locale} />
        </div>
      </Container>
    </section>
  );
}
