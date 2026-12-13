import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

export type BadgeTone = 'secondary' | 'primary' | 'sand' | 'success' | 'warning' | 'danger' | 'onDark';

const TONES: Record<BadgeTone, string> = {
  secondary: 'bg-secondary text-white',
  primary: 'bg-surface-warm text-primary-dark border border-primary-muted/50',
  sand: 'bg-surface-sunk text-ink-soft border border-sand',
  success: 'bg-success/12 text-success border border-success/35',
  warning: 'bg-warning/12 text-warning border border-warning/35',
  danger: 'bg-danger/12 text-danger border border-danger/35',
  onDark: 'bg-white/95 text-secondary',
};

export function Badge({
  children,
  tone = 'sand',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-caption font-bold',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
