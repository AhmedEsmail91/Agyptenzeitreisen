import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

/**
 * Variants map to roles, not to abstract colours:
 * `primary` is the main call to action (copper, white bold text),
 * `secondary` the deep-blue secondary action, `outline` and `ghost` the quiet ones,
 * `onDark` the version used on secondary-blue surfaces.
 *
 * Every size is at least 44px tall — comfortable for older hands and touch screens.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'onDark' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors ' +
  'duration-150 ease-out text-center disabled:cursor-not-allowed disabled:opacity-55 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-3';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary font-bold text-white shadow-hairline hover:bg-primary-dark focus-visible:outline-secondary',
  secondary: 'bg-secondary text-white hover:bg-secondary-light focus-visible:outline-primary',
  outline:
    'border-2 border-secondary bg-surface text-secondary hover:bg-secondary hover:text-white focus-visible:outline-primary',
  ghost: 'bg-transparent text-secondary underline-offset-4 hover:bg-surface-sunk hover:underline focus-visible:outline-primary',
  onDark:
    'border-2 border-cream/70 bg-transparent text-cream hover:bg-cream hover:text-secondary focus-visible:outline-primary-light',
  danger: 'bg-danger text-white hover:bg-danger/90 focus-visible:outline-danger',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-4 py-1.5 text-body-sm',
  md: 'min-h-13 px-6 py-2 text-body-lg',
  lg: 'min-h-15 px-8 py-3 text-body-lg',
};

type ButtonOwnProps<T extends ElementType> = {
  as?: T;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
};

type ButtonProps<T extends ElementType> = ButtonOwnProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof ButtonOwnProps<T>>;

/**
 * Polymorphic so a link that looks like a button stays an `<a>`. Rendering a
 * navigation control as a `<button>` breaks middle-click, keyboard and screen
 * reader expectations.
 */
export function Button<T extends ElementType = 'button'>({
  as,
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  className,
  children,
  ...rest
}: ButtonProps<T>) {
  const Component = (as ?? 'button') as ElementType;

  return (
    <Component
      className={cn(
        BASE,
        VARIANTS[variant],
        SIZES[size],
        // Small copper buttons fall under the large-text size, so they use the deeper copper.
        variant === 'primary' && size === 'sm' && 'bg-primary-dark',
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}
