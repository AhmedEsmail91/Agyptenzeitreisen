'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';

import { Icon } from '@/components/ui/Icon';
import { usePathname, useRouter } from '@/i18n/navigation';
import { LOCALES, LOCALE_LABEL, type Locale } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';

/**
 * Switches language while staying on the same page.
 *
 * `usePathname` returns the internal route key (`/trips/[slug]`), and the current
 * dynamic params come from `useParams`, so the same page is re-resolved under the
 * other language's URL (`/de/reisen/x` ⇄ `/en/trips/x`). The query string is carried
 * across so an active trip filter survives the switch.
 *
 * Both languages are written out in full — "Deutsch" / "English" — rather than as
 * flags or two-letter codes, which are easy to misread.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations('common');
  const current = useLocale() as Locale;
  const pathname = usePathname();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label={t('switchLanguage')}
      className={cn('inline-flex items-center gap-1', isPending && 'opacity-60', className)}
    >
      <Icon name="globe" size={18} className="me-1 text-ink-soft" />

      {LOCALES.map((locale) => {
        const active = locale === current;

        return (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-current={active ? 'true' : undefined}
            disabled={active || isPending}
            onClick={() => {
              startTransition(() => {
                const query = Object.fromEntries(searchParams.entries());
                router.replace(
                  // The route key plus its live params: typed loosely because the
                  // key is only known at runtime. next-intl resolves it per locale.
                  { pathname, params, query } as unknown as Parameters<typeof router.replace>[0],
                  { locale },
                );
              });
            }}
            className={cn(
              'min-h-10 rounded-md px-3 text-body-sm font-semibold transition-colors duration-150',
              active
                ? 'bg-secondary text-cream disabled:opacity-100'
                : 'text-secondary underline decoration-sand-muted underline-offset-4 hover:bg-surface-sunk hover:decoration-secondary',
            )}
          >
            {LOCALE_LABEL[locale]}
          </button>
        );
      })}
    </div>
  );
}
