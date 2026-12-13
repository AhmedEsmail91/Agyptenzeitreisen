import { getTranslations } from 'next-intl/server';

import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { ImageCarousel } from '@/components/ui/ImageCarousel';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import type { TripWithDerived } from '@/modules/trips/trip.types';

const MAX_PHOTOS = 12;

/**
 * Photographs from the galleries of published trips, as a full-width carousel.
 *
 * Photos are taken in turn from each trip (first photo of every trip, then the
 * second, …) so one trip with a large gallery does not fill the whole carousel.
 * Each caption names its trip and links to it.
 *
 * The section renders nothing at all when there are no images — an empty state here
 * would be noise, since the rails above already explain that no trips exist yet.
 */
export async function GalleryStrip({
  locale,
  trips,
}: {
  locale: Locale;
  trips: TripWithDerived[];
}) {
  const [t, tCard] = await Promise.all([
    getTranslations({ locale, namespace: 'home.gallery' }),
    getTranslations({ locale, namespace: 'trips.card' }),
  ]);

  const unique = [...new Map(trips.map((trip) => [trip.id, trip])).values()];
  const photos = interleave(unique.map((trip) => trip.gallery.map((image) => ({ image, trip })))).slice(
    0,
    MAX_PHOTOS,
  );

  if (photos.length === 0) return null;

  return (
    <section className="border-t border-sand bg-surface py-16 sm:py-20">
      <Container>
        <SectionHeading
          eyebrow={t('eyebrow')}
          title={t('title')}
          subtitle={t('subtitle')}
          align="center"
        />
      </Container>

      <ImageCarousel
        label={t('title')}
        className="mt-10"
        slides={photos.map(({ image, trip }, index) => {
          const tripTitle = pickLocale(trip.title, locale);
          return {
            id: `${trip.id}-${image.storageKey}-${index}`,
            src: image.url,
            alt: pickLocale(image.alt, locale) || tripTitle,
            caption: (
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-semibold text-secondary">{tripTitle}</span>
                <Link
                  href={{ pathname: '/trips/[slug]', params: { slug: trip.slug } }}
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-dark underline underline-offset-4"
                >
                  {tCard('details')}
                  <Icon name="arrow" size={18} flipRtl />
                </Link>
              </p>
            ),
          };
        })}
      />
    </section>
  );
}

/** [[a1, a2], [b1]] → [a1, b1, a2] */
function interleave<T>(lists: T[][]): T[] {
  const out: T[] = [];
  const longest = Math.max(0, ...lists.map((list) => list.length));
  for (let round = 0; round < longest; round += 1) {
    for (const list of lists) {
      const item = list[round];
      if (item !== undefined) out.push(item);
    }
  }
  return out;
}
