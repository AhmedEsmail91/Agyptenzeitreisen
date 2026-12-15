import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { formatPhoneForDisplay, buildWhatsappUrl } from '@/lib/utils/whatsapp';
import type { SiteSettings } from '@/modules/settings/settings.types';

/**
 * The closing band: the one deep-blue block on the page, so the way to get in touch
 * stands out at the end of every visit. Offers all three routes — phone (shown in
 * full), WhatsApp, and the written enquiry — because visitors have different
 * preferences and none of them should have to hunt.
 */
export async function ContactCta({
  locale,
  settings,
}: {
  locale: Locale;
  settings: SiteSettings;
}) {
  const [t, tSocial, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: 'home.cta' }),
    getTranslations({ locale, namespace: 'social' }),
    getTranslations({ locale, namespace: 'common' }),
  ]);

  const message = settings.whatsappMessage[locale]?.trim() || tSocial('whatsappDefaultMessage');
  const whatsappUrl = settings.whatsappNumber ? buildWhatsappUrl(settings.whatsappNumber, message) : '';
  const phone = settings.contactPhone || settings.whatsappNumber;

  return (
    <section className="bg-secondary py-16 sm:py-20">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <p className="u-label mb-4 text-primary-light">{t('eyebrow')}</p>
          <h2 className="text-h1 font-display font-semibold text-white">{t('title')}</h2>
          <p className="mt-4 text-body-lg text-cream">{t('subtitle')}</p>

          {phone ? (
            <a
              href={`tel:${phone.replace(/[^\d+]/g, '')}`}
              className="mt-8 inline-flex items-center gap-3 text-h2 font-bold text-white underline decoration-primary-light decoration-2 underline-offset-8"
            >
              <Icon name="phone" size={28} className="text-primary-light" />
              <span className="sr-only">{tCommon('callUs')}: </span>
              <span className="u-numeric">{formatPhoneForDisplay(phone)}</span>
            </a>
          ) : null}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
            <Button as={Link} href="/enquiry" variant="primary" size="lg" className="focus-visible:outline-cream!">
              <Icon name="mail" size={22} />
              {t('enquiry')}
            </Button>

            {whatsappUrl ? (
              <Button as="a" href={whatsappUrl} target="_blank" rel="noopener noreferrer" variant="onDark" size="lg">
                <Icon name="whatsapp" size={22} />
                {t('whatsapp')}
              </Button>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
