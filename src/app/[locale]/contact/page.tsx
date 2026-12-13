import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ReviewPlatformLinks } from '@/components/reviews/ReviewPlatformLinks';
import { PLATFORM_ICON } from '@/components/social/platform';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { buildAlternates } from '@/lib/seo/metadata';
import { pickLocale } from '@/lib/utils/localized';
import { buildWhatsappUrl, formatPhoneForDisplay } from '@/lib/utils/whatsapp';
import { getSiteSettings, getVisibleReviewPlatforms } from '@/modules/settings/settings.service';
import { getEnabledSocialLinks } from '@/modules/social/social.service';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.contact' });

  return {
    title: t('title'),
    description: t('description'),
    alternates: buildAlternates('/contact', locale),
    openGraph: { title: t('title'), description: t('description') },
  };
}

export default async function ContactPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [settings, socialLinks, t, tSocial, tReviews] = await Promise.all([
    getSiteSettings(),
    getEnabledSocialLinks(),
    getTranslations({ locale, namespace: 'contact' }),
    getTranslations({ locale, namespace: 'social' }),
    getTranslations({ locale, namespace: 'home.reviews' }),
  ]);
  const reviewPlatforms = getVisibleReviewPlatforms(settings);

  const message = settings.whatsappMessage[locale]?.trim() || tSocial('whatsappDefaultMessage');
  const whatsappUrl = settings.whatsappNumber
    ? buildWhatsappUrl(settings.whatsappNumber, message)
    : '';

  const address = pickLocale(settings.address, locale);
  const hours = pickLocale(settings.workingHours, locale);

  return (
    <>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')} />

      <Container className="py-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="space-y-6">
            <div className="flex flex-col gap-4 rounded-lg border-2 border-primary/40 bg-surface-warm p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-3 text-h3 font-display text-secondary">
                  <Icon name="mail" size={24} className="text-primary-dark" />
                  {t('enquiryTitle')}
                </h2>
                <p className="mt-2 text-body text-ink-soft">{t('enquiryBody')}</p>
              </div>
              <Button as={Link} href="/enquiry" variant="primary" className="shrink-0">
                {t('enquiryCta')}
              </Button>
            </div>

            {whatsappUrl ? (
              <div className="rounded-lg border border-primary-muted/35 bg-surface p-6 shadow-card u-accent-frame">
                <h2 className="flex items-center gap-3 text-h3 font-display text-secondary">
                  <span className="flex size-10 items-center justify-center rounded-full bg-success/12 text-success">
                    <Icon name="whatsapp" size={20} />
                  </span>
                  {t('whatsappTitle')}
                </h2>

                <p className="mt-3 text-body-sm text-ink-soft">{t('whatsappBody')}</p>

                <p className="u-numeric mt-4 text-h3 font-bold text-secondary">
                  {formatPhoneForDisplay(settings.whatsappNumber)}
                </p>

                <Button
                  as="a"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="outline"
                  className="mt-5"
                >
                  <Icon name="whatsapp" size={19} />
                  {tSocial('platforms.whatsapp')}
                </Button>
              </div>
            ) : null}

            <ul className="grid gap-4 sm:grid-cols-2">
              {settings.contactPhone ? (
                <ContactTile icon="phone" title={t('phoneTitle')}>
                  <a
                    href={`tel:${settings.contactPhone.replace(/\s/g, '')}`}
                    className="u-numeric transition-colors duration-150 hover:text-primary-dark"
                  >
                    {formatPhoneForDisplay(settings.contactPhone)}
                  </a>
                </ContactTile>
              ) : null}

              {settings.contactEmail ? (
                <ContactTile icon="mail" title={t('emailTitle')}>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="break-all transition-colors duration-150 hover:text-primary-dark"
                  >
                    {settings.contactEmail}
                  </a>
                </ContactTile>
              ) : null}

              {address ? (
                <ContactTile icon="pin" title={t('addressTitle')}>
                  {settings.mapUrl ? (
                    <a
                      href={settings.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors duration-150 hover:text-primary-dark"
                    >
                      {address}
                    </a>
                  ) : (
                    address
                  )}
                </ContactTile>
              ) : null}

              {hours ? (
                <ContactTile icon="clock" title={t('hoursTitle')}>
                  {hours}
                </ContactTile>
              ) : null}
            </ul>
          </div>

          <div className="flex flex-col gap-6">
            {reviewPlatforms.length > 0 ? (
              <aside className="rounded-lg border border-sand bg-surface-cool p-6">
                <SectionHeading title={tReviews('title')} subtitle={tReviews('subtitle')} as="h2" />
                <div className="mt-5">
                  <ReviewPlatformLinks platforms={reviewPlatforms} locale={locale} variant="list" />
                </div>
              </aside>
            ) : null}

            {socialLinks.length > 0 ? (
              <aside className="rounded-lg border border-sand bg-surface p-6 shadow-card">
                <SectionHeading title={t('followTitle')} subtitle={t('followBody')} as="h2" />

                <ul className="mt-6 space-y-2">
                  {socialLinks.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-md border border-sand px-4 py-3 text-body-sm font-semibold text-secondary transition-colors duration-150 hover:border-primary-muted hover:bg-primary-muted/8"
                      >
                        <Icon name={PLATFORM_ICON[link.platform]} size={19} className="text-primary-dark" />
                        <span className="min-w-0 truncate">
                          {link.label || tSocial(`platforms.${link.platform}`)}
                        </span>
                        <Icon name="arrow" size={16} flipRtl className="ms-auto shrink-0 text-sand-muted" />
                      </a>
                    </li>
                  ))}
                </ul>
              </aside>
            ) : null}
          </div>
        </div>
      </Container>
    </>
  );
}

function ContactTile({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="rounded-lg border border-sand bg-surface p-5 shadow-hairline">
      <h3 className="mb-2 flex items-center gap-2 text-caption font-semibold text-ink-soft">
        <Icon name={icon} size={16} className="text-primary-dark" />
        {title}
      </h3>
      <p className="text-body-sm font-semibold text-secondary">{children}</p>
    </li>
  );
}
