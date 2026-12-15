'use client';

import { Link, usePathname } from '@/i18n/navigation';
import type { StaticPathname } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';

/**
 * Client-side only because it reads the current path to mark the active item.
 * `aria-current="page"` carries that state to assistive technology; the underline is
 * the visual half of the same signal — never colour alone.
 *
 * `usePathname` returns the internal route key (`/trips/[slug]`), so matching works
 * the same in German and English.
 */
export function NavLink({
  href,
  label,
  onNavigate,
  variant = 'header',
}: {
  href: StaticPathname;
  label: string;
  onNavigate?: () => void;
  variant?: 'header' | 'drawer';
}) {
  const pathname = usePathname();
  const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);

  if (variant === 'drawer') {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'flex min-h-14 items-center rounded-md px-4 text-body-lg font-semibold transition-colors duration-150',
          isActive ? 'bg-surface-warm text-secondary underline decoration-primary-dark decoration-2 underline-offset-6' : 'text-ink hover:bg-surface-sunk',
        )}
      >
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        // Compact at 1024px so the full navigation fits ordinary laptop screens.
        'whitespace-nowrap rounded-md px-1.5 py-2 text-body-sm font-semibold transition-colors duration-150 xl:px-3 xl:text-body',
        'underline-offset-8 decoration-2',
        isActive ? 'text-secondary underline decoration-primary-dark' : 'text-ink hover:text-secondary hover:underline hover:decoration-sand-muted',
      )}
    >
      {label}
    </Link>
  );
}
