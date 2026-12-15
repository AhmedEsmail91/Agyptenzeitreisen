import Image from 'next/image';

import { SITE } from '@/config/site';
import { cn } from '@/lib/utils/cn';

/**
 * The brand logo.
 *
 * Three forms, all from `SITE.logo` (CLAUDE.md §33):
 * - `mark`: the eyes and the ankh alone, for small spaces beside the company name set
 *   in type (mobile menu, admin).
 * - `compact`: the name under smaller symbols, so the lettering stays readable at
 *   header size.
 * - `full`: the complete logo with "Ägypten Zeitreisen", where it is shown large
 *   (footer, about page, hero).
 *
 * `onDark` swaps in the artwork made for navy surfaces. The image keeps its file's
 * aspect ratio: only the height is chosen, never both sides. Pass `sizeClassName`
 * (e.g. `h-12 w-auto lg:h-16`) instead of a fixed size to vary it by breakpoint.
 *
 * Without a configured logo it renders a neutral placeholder pictogram.
 */
export function Logo({
  height = 44,
  variant = 'mark',
  onDark = false,
  companyName,
  decorative = false,
  className,
  sizeClassName,
  priority = false,
}: {
  /** Rendered height in CSS pixels; the width follows from the file. */
  height?: number;
  variant?: 'mark' | 'compact' | 'full';
  onDark?: boolean;
  companyName: string;
  /** Set when the company name is written right beside the logo, so it is not read twice. */
  decorative?: boolean;
  className?: string;
  /** Responsive height classes; replaces the fixed `height` box. Must keep `w-auto`. */
  sizeClassName?: string;
  priority?: boolean;
}) {
  if (SITE.logo) {
    const asset = SITE.logo[variant];
    const width = Math.round((height * asset.width) / asset.height);
    return (
      <Image
        src={onDark ? asset.srcOnDark : asset.src}
        alt={decorative ? '' : companyName}
        width={width}
        height={height}
        priority={priority}
        className={cn('shrink-0 object-contain', sizeClassName, className)}
        style={sizeClassName ? undefined : { width, height }}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      width={height}
      height={height}
      role="img"
      aria-label={companyName}
      className={cn('shrink-0', className)}
    >
      <circle cx="24" cy="24" r="24" className="fill-secondary" />
      <circle cx="31" cy="16" r="4.5" className="fill-primary-light" />
      <path d="M9 35 21 15l12 20Z" className="fill-primary-muted" />
      <path d="M21 15 33 35h-8.5Z" className="fill-primary" />
      <path d="M27 35l7.5-11.5L42 35Z" className="fill-primary-light" opacity="0.9" />
      <path d="M8 37h32" className="stroke-cream" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
