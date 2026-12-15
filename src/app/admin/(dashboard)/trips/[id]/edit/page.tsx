import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { AdminPage } from '@/components/admin/AdminPage';
import { TripForm } from '@/components/admin/TripForm';
import { localizedPath } from '@/lib/seo/metadata';
import { Icon } from '@/components/ui/Icon';
import { getAdminLocale } from '@/i18n/admin-locale';
import { AppError } from '@/lib/http/errors';
import { requireAdmin } from '@/modules/auth/auth.service';
import { getTripByIdOrThrow } from '@/modules/trips/trip.service';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const trip = await getTripByIdOrThrow(id);
    return { title: `Edit · ${trip.title.de || trip.title.en}` };
  } catch {
    return { title: 'Edit trip' };
  }
}

export default async function EditTripPage({ params }: PageProps) {
  await requireAdmin();
  const { id } = await params;
  const locale = await getAdminLocale();
  const t = await getTranslations({ locale, namespace: 'admin.tripForm' });

  let trip;
  try {
    trip = await getTripByIdOrThrow(id);
  } catch (error) {
    // A missing trip is a 404, not a crash; anything else is a real failure.
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }

  return (
    <AdminPage
      title={trip.title.de || trip.title.en}
      description={t('lastUpdated', {
        date: new Date(trip.updatedAt).toISOString().slice(0, 10),
      })}
      action={
        trip.published ? (
          <Link
            href={localizedPath({ pathname: '/trips/[slug]', params: { slug: trip.slug } }, 'de')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-sand px-4 py-2.5 text-body-sm font-semibold text-secondary transition-colors duration-150 hover:border-primary-muted hover:bg-primary-muted/8"
          >
            <Icon name="globe" size={17} />
            {t('viewOnSite')}
          </Link>
        ) : null
      }
    >
      <TripForm trip={trip} />
    </AdminPage>
  );
}
