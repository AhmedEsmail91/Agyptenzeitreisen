import type { Metadata, Viewport } from 'next';
import { Lora, Source_Sans_3 } from 'next/font/google';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import '../globals.css';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { FloatingContact } from '@/components/social/FloatingContact';
import { CANONICAL_ORIGIN, SITE } from '@/config/site';
import { LOCALES, LOCALE_DIRECTION, LOCALE_TAG, routing, type Locale } from '@/i18n/routing';
import { buildAlternates } from '@/lib/seo/metadata';
import { pickLocale } from '@/lib/utils/localized';
import { getSiteSettings } from '@/modules/settings/settings.service';
import { getEnabledSocialLinks } from '@/modules/social/social.service';

/*
 * Two families, chosen for legibility first (CLAUDE.md §12):
 *   Source Sans 3 — body and UI. Open shapes, generous x-height, clear numerals,
 *                   full German character set; comfortable for older readers.
 *   Lora          — headings. A calm, moderate-contrast serif that gives the brand
 *                   warmth without the hairline strokes that blur at a distance.
 *
 * Self-hosted by next/font: no third-party request at runtime, no layout shift.
 */
const sourceSans = Source_Sans_3({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '600', '700'],
  variable: '--font-source-sans',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
  variable: '--font-lora',
  display: 'swap',
});

/** Message namespaces used by client components on the public site. */
const CLIENT_MESSAGE_NAMESPACES = ['common', 'nav', 'reservation', 'social', 'trips', 'errors'] as const;

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: Omit<LocaleLayoutProps, 'children'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const [t, settings] = await Promise.all([
    getTranslations({ locale, namespace: 'meta.home' }),
    getSiteSettings(),
  ]);

  // The admin's SEO overrides win; the translated copy is the fallback.
  const companyName = pickLocale(settings.companyName, locale) || SITE.name;
  const title = pickLocale(settings.seoTitle, locale) || t('title');
  const description = pickLocale(settings.seoDescription, locale) || t('description');

  return {
    // Relative metadata URLs (the Open Graph image) resolve on the official domain.
    metadataBase: new URL(CANONICAL_ORIGIN),
    title: { default: title, template: `%s — ${companyName}` },
    description,
    applicationName: companyName,
    alternates: buildAlternates('/', locale),
    openGraph: {
      type: 'website',
      siteName: companyName,
      locale: LOCALE_TAG[locale],
      title,
      description,
      alternateLocale: LOCALES.filter((entry) => entry !== locale).map((entry) => LOCALE_TAG[entry]),
      images: [{ url: SITE.ogImage, width: 1200, height: 630, alt: companyName }],
    },
    twitter: { card: 'summary_large_image', title, description },
    robots: { index: true, follow: true },
  };
}

/**
 * The locale layout is this tree's root layout: it owns `<html>` because `lang` and
 * `dir` are locale-derived, and nothing below it should ever set direction again.
 * CLAUDE.md §11.
 */
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  const [t, settings, socialLinks, messages] = await Promise.all([
    getTranslations({ locale, namespace: 'common' }),
    getSiteSettings(),
    getEnabledSocialLinks(),
    getMessages({ locale }),
  ]);

  // Client components only need these namespaces; the admin catalogue and server-only
  // page copy stay on the server.
  const clientMessages = Object.fromEntries(
    CLIENT_MESSAGE_NAMESPACES.map((namespace) => [namespace, messages[namespace]]),
  );

  return (
    <html
      lang={locale}
      dir={LOCALE_DIRECTION[locale]}
      className={`${sourceSans.variable} ${lora.variable}`}
    >
      <body className="flex min-h-dvh flex-col bg-page text-ink antialiased">
        <NextIntlClientProvider messages={clientMessages}>
          <a
            href="#main"
            className="sr-only rounded-md bg-secondary px-5 py-3 text-body font-semibold text-cream focus:not-sr-only focus:absolute focus:top-3 focus:z-100 focus:inline-block focus:start-3"
          >
            {t('skipToContent')}
          </a>

          <SiteHeader locale={locale as Locale} settings={settings} />

          <main id="main" className="flex-1">
            {children}
          </main>

          <SiteFooter locale={locale as Locale} settings={settings} socialLinks={socialLinks} />
          <FloatingContact
            whatsappNumber={settings.whatsappNumber}
            whatsappMessage={settings.whatsappMessage}
            socialLinks={socialLinks}
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
