import Image from 'next/image';

import { SITE } from '@/config/site';
import { cn } from '@/lib/utils/cn';

/**
 * The brand mark.
 *
 * When a logo file is configured in `SITE.logo` it is shown as an image, never
 * redrawn and never stretched (CLAUDE.md §24). Until then this renders a neutral
 * pictogram — a pyramid under a sun in a night-blue roundel — that sits beside the
 * company name set in type. It is deliberately simple: a placeholder mark, not an
 * invented brand identity.
 */
export function Logo({
  size = 44,
  companyName,
  className,
  priority = false,
}: {
  size?: number;
  companyName: string;
  className?: string;
  priority?: boolean;
}) {
  if (SITE.logo) {
    const height = Math.round((size * SITE.logo.height) / SITE.logo.width);
    return (
      <Image
        src={SITE.logo.src}
        alt={companyName}
        width={size}
        height={height}
        priority={priority}
        className={cn('object-contain', className)}
        style={{ width: size, height }}
        sizes={`${size}px`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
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
