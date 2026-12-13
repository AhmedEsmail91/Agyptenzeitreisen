import { getTranslations } from 'next-intl/server';

import { ReviewPlatformLinks } from '@/components/reviews/ReviewPlatformLinks';
import { PLATFORM_ICON } from '@/components/social/platform';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';
import { MAIN_NAV } from '@/config/navigation';
import { SITE } from '@/config/site';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { pickLocale } from '@/lib/utils/localized';
import { formatPhoneForDisplay } from '@/lib/utils/whatsapp';
import { getVisibleReviewPlatforms } from '@/modules/settings/settings.service';
import type { SiteSettings } from '@/modules/settings/settings.types';
import type { SocialLink } from '@/modules/social/social.types';

/**
 * A warm, light footer: brand and description, the five pages, every contact
 * channel written out in full, the review platforms and the social links.
 */
export async function SiteFooter({
  locale,
  settings,
  socialLinks,
}: {
  locale: Locale;
  settings: SiteSettings;
  socialLinks: SocialLink[];
}) {
  const [t, tNav, tSocial] = await Promise.all([
    getTranslations({ locale, namespace: 'footer' }),
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'social' }),
  ]);

  const companyName = pickLocale(settings.companyName, locale) || SITE.name;
  const about = pickLocale(settings.about, locale) || t('about');
  const address = pickLocale(settings.address, locale);
  const hours = pickLocale(settings.workingHours, locale);
  const reviewPlatforms = getVisibleReviewPlatforms(settings);

  return (
    <footer className="mt-auto border-t border-sand bg-surface-warm text-ink">
      <Container>
        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3">
              <Logo companyName={companyName} size={52} />
              <span className="font-display text-h3 font-semibold text-secondary">{companyName}</span>
            </div>
            <p className="mt-4 max-w-sm text-body-sm text-ink-soft">{about}</p>
          </div>

          <nav aria-labelledby="footer-explore">
            <h2 id="footer-explore" className="mb-4 text-body-lg font-bold text-secondary">
              {t('explore')}
            </h2>
            <ul className="space-y-2">
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-10 items-center text-body-sm text-ink underline-offset-4 hover:text-secondary hover:underline"
                  >
                    {tNav(item.labelKey)}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/enquiry"
                  className="inline-flex min-h-10 items-center text-body-sm font-semibold text-primary-dark underline underline-offset-4 hover:text-secondary"
                >
                  {tNav('bookNow')}
                </Link>
              </li>
            </ul>
          </nav>

          <section aria-labelledby="footer-contact">
            <h2 id="footer-contact" className="mb-4 text-body-lg font-bold text-secondary">
              {t('contact')}
            </h2>
            <ul className="space-y-3 text-body-sm">
              {settings.contactPhone ? (
                <li className="flex items-start gap-3">
                  <Icon name="phone" size={20} className="mt-0.5 shrink-0 text-primary-dark" />
                  <a
                    href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`}
                    className="u-numeric font-semibold text-secondary hover:underline"
                  >
                    {formatPhoneForDisplay(settings.contactPhone)}
                  </a>
                </li>
              ) : null}

              {settings.whatsappNumber ? (
                <li className="flex items-start gap-3">
                  <Icon name="whatsapp" size={20} className="mt-0.5 shrink-0 text-primary-dark" />
                  <span>
                    <span className="sr-only">WhatsApp: </span>
                    <span className="u-numeric">{formatPhoneForDisplay(settings.whatsappNumber)}</span>
                  </span>
                </li>
              ) : null}

              {settings.contactEmail ? (
                <li className="flex items-start gap-3">
                  <Icon name="mail" size={20} className="mt-0.5 shrink-0 text-primary-dark" />
                  <a href={`mailto:${settings.contactEmail}`} className="break-all text-secondary hover:underline">
                    {settings.contactEmail}
                  </a>
                </li>
              ) : null}

              {address ? (
                <li className="flex items-start gap-3">
                  <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-primary-dark" />
                  <span>{address}</span>
                </li>
              ) : null}

              {hours ? (
                <li className="flex items-start gap-3">
                  <Icon name="clock" size={20} className="mt-0.5 shrink-0 text-primary-dark" />
                  <span>{hours}</span>
                </li>
              ) : null}
            </ul>
          </section>

          {reviewPlatforms.length > 0 || socialLinks.length > 0 ? (
            <div className="space-y-8">
              {reviewPlatforms.length > 0 ? (
                <section aria-labelledby="footer-reviews">
                  <h2 id="footer-reviews" className="mb-4 text-body-lg font-bold text-secondary">
                    {t('reviews')}
                  </h2>
                  <ReviewPlatformLinks platforms={reviewPlatforms} locale={locale} variant="list" />
                </section>
              ) : null}

              {socialLinks.length > 0 ? (
                <section aria-labelledby="footer-follow">
                  <h2 id="footer-follow" className="mb-4 text-body-lg font-bold text-secondary">
                    {t('follow')}
                  </h2>
                  <ul className="flex flex-wrap gap-2.5">
                    {socialLinks.map((link) => (
                      <li key={link.id}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex size-12 items-center justify-center rounded-md border-2 border-sand bg-surface text-secondary transition-colors duration-150 hover:border-secondary"
                        >
                          <Icon name={PLATFORM_ICON[link.platform]} size={22} />
                          <span className="sr-only">{link.label || tSocial(`platforms.${link.platform}`)}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 border-t border-sand py-6 text-caption text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="u-numeric">© {new Date().getFullYear()}</span> {companyName}. {t('rights')}
          </p>
          <p>{t('builtWith')}</p>
        </div>
      </Container>
    </footer>
  );
}
