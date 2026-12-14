import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

/**
 * The offer sheet's card: white surface, hairline sand border, warm low shadow.
 * `accent` adds the inset orange frame used for emphasised rows.
 */
export function Card({
  children,
  className,
  tone = 'default',
  as: Component = 'div',
}: {
  children: ReactNode;
  className?: string;
  tone?: 'default' | 'accent' | 'sunk' | 'secondary';
  as?: 'div' | 'article' | 'section' | 'li';
}) {
  const tones = {
    default: 'bg-surface border-sand shadow-card',
    accent: 'bg-surface border-primary-muted/35 shadow-card u-accent-frame',
    sunk: 'bg-surface-sunk border-sand',
    secondary: 'bg-secondary border-secondary-light text-cream shadow-lifted',
  } as const;

  return (
    <Component className={cn('rounded-lg border', tones[tone], className)}>{children}</Component>
  );
}
