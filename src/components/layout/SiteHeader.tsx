import { getTranslations } from 'next-intl/server';

import { LocaleSwitcher } from './LocaleSwitcher';
import { MobileMenu } from './MobileMenu';
import { NavLink } from './NavLink';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';
import { MAIN_NAV } from '@/config/navigation';
import { SITE } from '@/config/site';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import { formatPhoneForDisplay } from '@/lib/utils/whatsapp';
import type { SiteSettings } from '@/modules/settings/settings.types';

/**
 * A white header with two rows:
 *
 * 1. A slim service bar — the phone number, written out and clickable, and the
 *    language choice. Older visitors often prefer to call, so the number is never
 *    more than a glance away.
 * 2. The brand (the logo with the company name under it and the slogan from the
 *    settings below that), five plain navigation links and one compact call to action.
 *
 * The full navigation shows from 1024px (`lg`), so ordinary laptop screens get it
 * rather than the phone drawer; links and the button are kept compact to fit.
 *
 * A Server Component; only the drawer, the active-link marker and the language
 * switcher are client components. CLAUDE.md §14.
 */
export async function SiteHeader({
  locale,
  settings,
}: {
  locale: Locale;
  settings: SiteSettings;
}) {
  const [t, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'common' }),
  ]);

  const companyName = pickLocale(settings.companyName, locale) || SITE.name;
  // The slogan is edited under Settings; the built-in line stands in while it is empty.
  const tagline = pickLocale(settings.tagline, locale) || tCommon('brandTagline');
  const phone = settings.contactPhone || settings.whatsappNumber;

  const navItems = MAIN_NAV.map((item) => ({ href: item.href, label: t(item.labelKey) }));

  return (
    <header className="sticky top-0 z-50 border-b-4 border-primary bg-surface shadow-hairline">
      <div className="hidden border-b border-sand bg-surface-cool md:block">
        <Container>
          <div className="flex min-h-11 items-center justify-between gap-4 py-1">
            {phone ? (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                className="flex items-center gap-2 text-body-sm font-semibold text-secondary hover:underline"
              >
                <Icon name="phone" size={18} className="text-primary-dark" />
                <span>{tCommon('callUs')}:</span>
                <span className="u-numeric">{formatPhoneForDisplay(phone)}</span>
              </a>
            ) : (
              <span />
            )}

            <LocaleSwitcher />
          </div>
        </Container>
      </div>

      <Container>
        <div className="flex items-center justify-between gap-2 py-2 sm:gap-3 lg:gap-2 xl:gap-4">
          <Link href="/" className="flex shrink-0 flex-col items-center gap-1 rounded-md py-1">
            <Logo
              variant="compact"
              companyName={companyName}
              priority
              sizeClassName="h-12 w-auto sm:h-14 xl:h-16"
            />
            {/* Edited in the dashboard, so any length: balanced lines, at most two. */}
            <span className="hidden max-w-[19rem] text-center text-caption leading-snug text-ink-soft sm:block xl:max-w-sm">
              <span className="u-clamp-2 text-balance">{tagline}</span>
            </span>
          </Link>

          <nav aria-label={t('mainLabel')} className="hidden items-center lg:flex xl:gap-1">
            {navItems.map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} />
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {/* The wrapper decides visibility: the button's own `inline-flex` would beat `hidden`. */}
            <span className="hidden sm:block">
              <Button as={Link} href="/enquiry" variant="primary" size="sm" className="whitespace-nowrap">
                {t('bookNow')}
              </Button>
            </span>

            <MobileMenu items={navItems} companyName={companyName} phone={phone} />
          </div>
        </div>
      </Container>
    </header>
  );
}
