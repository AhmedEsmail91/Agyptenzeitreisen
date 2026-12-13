'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/utils/cn';

export interface CarouselSlide {
  /** Stable key for the slide. */
  id: string;
  src: string;
  alt: string;
  /** Shown under the photograph while the slide is active — never on top of it. */
  caption?: ReactNode;
}

/**
 * A full-width photo carousel.
 *
 * Built for older visitors: no autoplay (moving content that cannot be read at
 * one's own pace is an accessibility failure), large 56px arrow buttons on solid
 * white so they stay visible on any photograph, a written "3 / 8" counter instead
 * of tiny dots, and captions set below the image at full contrast.
 *
 * The track is a native scroll-snap container, so touch swiping and trackpads work
 * without a gesture library; the buttons and the arrow keys only scroll it. Slides
 * are found and scrolled with `scrollIntoView`, which follows the writing
 * direction, so nothing here assumes left-to-right.
 *
 * Every slide has the same fixed height and the photo is cropped to it
 * (`object-cover`), so photos of different sizes never move the page.
 */
export function ImageCarousel({
  slides,
  label,
  priority = false,
  className,
}: {
  slides: CarouselSlide[];
  /** Accessible name of the carousel, e.g. the section title. */
  label: string;
  /** Load the first photo eagerly (only when the carousel is near the top of the page). */
  priority?: boolean;
  className?: string;
}) {
  const t = useTranslations('common');
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const count = slides.length;

  // The visible slide drives the counter and the caption, however it was reached.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || count < 2) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(Number((entry.target as HTMLElement).dataset.index ?? 0));
          }
        }
      },
      { root: track, threshold: 0.6 },
    );

    for (const slide of Array.from(track.children)) observer.observe(slide);
    return () => observer.disconnect();
  }, [count]);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || count === 0) return;

      const target = track.children[(index + count) % count];
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'start',
      });
    },
    [count],
  );

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();

    // "Forward" is the reading direction: right in German and English.
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const forward = rtl ? event.key === 'ArrowLeft' : event.key === 'ArrowRight';
    goTo(active + (forward ? 1 : -1));
  }

  if (count === 0) return null;

  const caption = slides[active]?.caption;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn('w-full', className)}
    >
      <div className="relative bg-secondary-dark">
        <ul
          ref={trackRef}
          tabIndex={0}
          aria-label={label}
          className="u-no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-offset-[-3px]"
        >
          {slides.map((slide, index) => (
            <li
              key={slide.id}
              data-index={index}
              aria-roledescription="slide"
              aria-label={`${t('image')} ${index + 1} ${t('of')} ${count}`}
              className="relative w-full shrink-0 snap-start"
            >
              {/* Fixed band: wide on large screens, close to 3:2 on phones. */}
              <div className="relative h-[min(max(16rem,56vw),78svh)] w-full">
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  sizes="100vw"
                  priority={priority && index === 0}
                  className="object-cover"
                />
              </div>
            </li>
          ))}
        </ul>

        {count > 1 ? (
          <>
            <CarouselButton
              label={t('previous')}
              direction="back"
              onClick={() => goTo(active - 1)}
              className="start-3 sm:start-6"
            />
            <CarouselButton
              label={t('next')}
              direction="forward"
              onClick={() => goTo(active + 1)}
              className="end-3 sm:end-6"
            />
          </>
        ) : null}
      </div>

      {caption || count > 1 ? (
        <div className="mx-auto flex w-full max-w-7xl items-start justify-between gap-4 px-5 pt-4 sm:px-6 lg:px-8">
          <div aria-live="polite" className="min-w-0 text-body text-ink">
            {caption}
          </div>

          {count > 1 ? (
            <p className="u-numeric shrink-0 text-body font-semibold text-secondary">
              <span className="sr-only">{t('image')} </span>
              {active + 1} / {count}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function CarouselButton({
  label,
  direction,
  onClick,
  className,
}: {
  label: string;
  direction: 'back' | 'forward';
  onClick: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'absolute top-1/2 flex size-14 -translate-y-1/2 items-center justify-center rounded-full border border-sand bg-surface text-secondary shadow-lifted transition-colors duration-150 ease-out hover:bg-surface-warm hover:text-primary-dark',
        className,
      )}
    >
      <Icon
        name="arrow"
        size={24}
        flipRtl
        className={direction === 'back' ? 'rotate-180' : undefined}
      />
    </button>
  );
}
