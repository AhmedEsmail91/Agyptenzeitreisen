import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { EnquiryPageBody } from '@/components/reservations/EnquiryPageBody';
import { PageHeader } from '@/components/ui/PageHeader';
import type { Locale } from '@/i18n/routing';
import { buildAlternates } from '@/lib/seo/metadata';
import { getReservationAvailability } from '@/modules/settings/settings.service';

export const dynamic = 'force-dynamic';

type EnquiryPageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: EnquiryPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.enquiry' });
  return {
    title: t('title'),
    description: t('description'),
    alternates: buildAlternates('/enquiry', locale),
  };
}

/** A general reservation request, not tied to one trip. */
export default async function EnquiryPage({ params }: EnquiryPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [{ settings, availability }, t] = await Promise.all([
    getReservationAvailability(),
    getTranslations({ locale, namespace: 'reservation.page' }),
  ]);

  return (
    <>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')} />
      <EnquiryPageBody locale={locale} settings={settings} availability={availability} trip={null} />
    </>
  );
}
