import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { AdminPage } from '@/components/admin/AdminPage';
import { ReservationInbox } from '@/components/admin/ReservationInbox';
import { getAdminLocale } from '@/i18n/admin-locale';
import { cn } from '@/lib/utils/cn';
import { requireAdmin } from '@/modules/auth/auth.service';
import { reservationQuerySchema } from '@/modules/reservations/reservation.schema';
import { getReservationCounts, listReservations } from '@/modules/reservations/reservation.service';
import { RESERVATION_STATUSES } from '@/modules/reservations/reservation.types';

export const metadata: Metadata = { title: 'Reservations' };
export const dynamic = 'force-dynamic';

type ReservationsPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * The reservation-request inbox. Filtering and paging live in the URL, so a
 * filtered view can be bookmarked and the back button behaves.
 */
export default async function AdminReservationsPage({ searchParams }: ReservationsPageProps) {
  await requireAdmin();
  const locale = await getAdminLocale();
  const raw = await searchParams;

  const parsed = reservationQuerySchema.safeParse({
    status: typeof raw.status === 'string' ? raw.status : undefined,
    page: typeof raw.page === 'string' ? raw.page : undefined,
  });
  const query = parsed.success ? parsed.data : { page: 1, pageSize: 25 };

  const [t, result, counts] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.reservations' }),
    listReservations(query),
    getReservationCounts(),
  ]);

  const filters: { key: string; label: string; href: string; count: number; active: boolean }[] = [
    { key: 'all', label: t('filterAll'), href: '/admin/reservations', count: counts.total, active: !query.status },
    ...RESERVATION_STATUSES.map((status) => ({
      key: status,
      label: t(`status.${status}`),
      href: `/admin/reservations?status=${status}`,
      count: counts[status],
      active: query.status === status,
    })),
  ];

  const pageHref = (page: number) =>
    `/admin/reservations?${new URLSearchParams({ ...(query.status ? { status: query.status } : {}), page: String(page) })}`;

  return (
    <AdminPage title={t('title')} description={t('description')}>
      <nav aria-label={t('filterLabel')} className="mb-6 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={filter.href}
            aria-current={filter.active ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-2 rounded-md border px-3 py-2 text-body-sm font-semibold transition-colors duration-150',
              filter.active
                ? 'border-secondary bg-secondary text-white'
                : 'border-sand bg-surface text-secondary hover:border-secondary',
            )}
          >
            {filter.label}
            <span
              className={cn(
                'u-numeric rounded-sm px-1.5 text-caption',
                filter.active ? 'bg-white/15' : filter.key === 'NEW' && filter.count > 0 ? 'bg-primary text-secondary' : 'bg-surface-sunk',
              )}
            >
              {filter.count}
            </span>
          </Link>
        ))}
      </nav>

      <ReservationInbox key={`${query.status ?? 'all'}-${query.page}`} items={result.items} filtered={Boolean(query.status)} />

      {result.pageCount > 1 ? (
        <nav className="mt-6 flex items-center justify-between gap-4 text-body-sm" aria-label={t('pagination', { page: result.page, pageCount: result.pageCount })}>
          {result.page > 1 ? (
            <Link href={pageHref(result.page - 1)} className="font-semibold text-secondary underline">
              ←
            </Link>
          ) : (
            <span />
          )}
          <span className="u-numeric text-ink-soft">
            {t('pagination', { page: result.page, pageCount: result.pageCount })}
          </span>
          {result.page < result.pageCount ? (
            <Link href={pageHref(result.page + 1)} className="font-semibold text-secondary underline">
              →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </AdminPage>
  );
}
