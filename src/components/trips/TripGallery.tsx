import { ImageCarousel } from '@/components/ui/ImageCarousel';
import type { Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import type { TripImage } from '@/modules/trips/trip.types';

/**
 * A trip's photos as a full-width carousel. The alt text written in the dashboard
 * doubles as the caption, so a described photo is described for everyone.
 */
export function TripGallery({
  images,
  locale,
  tripTitle,
}: {
  images: TripImage[];
  locale: Locale;
  tripTitle: string;
}) {
  if (images.length === 0) return null;

  return (
    <ImageCarousel
      label={tripTitle}
      slides={images.map((image, index) => {
        const description = pickLocale(image.alt, locale);
        return {
          id: `${image.storageKey}-${index}`,
          src: image.url,
          alt: description || `${tripTitle} – ${index + 1}`,
          caption: description || undefined,
        };
      })}
    />
  );
}
