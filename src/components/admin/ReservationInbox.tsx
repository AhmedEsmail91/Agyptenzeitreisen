'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Select, Textarea } from '@/components/ui/Input';
import { ApiClientError, api } from '@/lib/http/client';
import {
  RESERVATION_STATUSES,
  type ReservationRequest,
  type ReservationStatus,
} from '@/modules/reservations/reservation.types';

const STATUS_TONE: Record<ReservationStatus, BadgeTone> = {
  NEW: 'primary',
  CONTACTED: 'secondary',
  CONFIRMED: 'success',
  DECLINED: 'sand',
  CANCELLED: 'danger',
};

/**
 * The reservation-request list: one card per request with the customer's details
 * and a small form to move it through the manual workflow. Nothing here books,
 * charges or changes seat counts — that stays a deliberate human step.
 */
export function ReservationInbox({ items, filtered }: { items: ReservationRequest[]; filtered: boolean }) {
  const t = useTranslations('admin.reservations');
  const [rows, setRows] = useState(items);

  if (rows.length === 0) {
    return (
      <EmptyState
        icon="clipboard"
        title={filtered ? t('empty.filteredTitle') : t('empty.title')}
        body={t('empty.body')}
      />
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {rows.map((item) => (
        <li key={item.id}>
          <ReservationCard
            item={item}
            onSaved={(next) => setRows((current) => current.map((row) => (row.id === next.id ? next : row)))}
          />
        </li>
      ))}
    </ul>
  );
}

function ReservationCard({
  item,
  onSaved,
}: {
  item: ReservationRequest;
  onSaved: (next: ReservationRequest) => void;
}) {
  const t = useTranslations('admin.reservations');
  const tLanguage = useTranslations('admin.language');
  const format = useFormatter();
  const [status, setStatus] = useState<ReservationStatus>(item.status);
  const [note, setNote] = useState(item.adminNote);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const dirty = status !== item.status || note !== item.adminNote;

  async function save() {
    setSaving(true);
    setResult(null);
    try {
      const updated = await api.patch<ReservationRequest>(`/api/reservations/${item.id}`, {
        status,
        adminNote: note,
      });
      onSaved(updated);
      setResult({ tone: 'success', text: t('saved') });
    } catch (error) {
      setResult({
        tone: 'danger',
        text: error instanceof ApiClientError ? error.displayMessage : t('error'),
      });
    } finally {
      setSaving(false);
    }
  }

  const phoneHref = `tel:${item.phone.replace(/[^\d+]/g, '')}`;

  return (
    <article className="rounded-lg border border-sand bg-surface p-5 shadow-hairline">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-h3 font-bold text-secondary">{item.name}</h2>
          <p className="text-body-sm font-semibold text-ink">{t('travellers', { count: item.travellers })}</p>
          <p className="text-caption text-ink-soft">
            {t('received', { date: format.dateTime(new Date(item.createdAt), { dateStyle: 'medium', timeStyle: 'short' }) })}
          </p>
        </div>
        <Badge tone={STATUS_TONE[item.status]}>{t(`status.${item.status}`)}</Badge>
      </header>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <dl className="grid content-start gap-x-6 gap-y-3 text-body-sm sm:grid-cols-2">
          <div>
            <dt className="text-caption font-semibold text-ink-soft">{t('trip')}</dt>
            <dd className="font-semibold text-ink">{item.tripTitle || t('generalEnquiry')}</dd>
          </div>
          <div>
            <dt className="text-caption font-semibold text-ink-soft">{t('preferredDate')}</dt>
            <dd className="u-numeric">{item.preferredDate || '—'}</dd>
          </div>
          <div>
            <dt className="text-caption font-semibold text-ink-soft">{t('phone')}</dt>
            <dd>
              <a href={phoneHref} className="u-numeric inline-flex items-center gap-1.5 font-semibold text-secondary hover:underline">
                <Icon name="phone" size={15} />
                {item.phone}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-caption font-semibold text-ink-soft">{t('email')}</dt>
            <dd className="break-all">
              {item.email ? (
                <a href={`mailto:${item.email}`} className="font-semibold text-secondary hover:underline">
                  {item.email}
                </a>
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-caption font-semibold text-ink-soft">{t('language')}</dt>
            <dd>{tLanguage(item.locale)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-caption font-semibold text-ink-soft">{t('message')}</dt>
            <dd className="whitespace-pre-line">{item.message || <span className="text-ink-soft">{t('noMessage')}</span>}</dd>
          </div>
        </dl>

        <div className="flex flex-col gap-3 rounded-md bg-surface-sunk p-4">
          <Field label={t('statusLabel')}>
            {(props) => (
              <Select {...props} value={status} onChange={(event) => setStatus(event.target.value as ReservationStatus)}>
                {RESERVATION_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {t(`status.${value}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('note')} hint={t('noteHint')}>
            {(props) => <Textarea {...props} rows={3} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} />}
          </Field>
          <Button type="button" size="sm" variant="secondary" onClick={save} disabled={!dirty || saving}>
            {saving ? t('saving') : t('save')}
          </Button>
          {result ? <Alert tone={result.tone}>{result.text}</Alert> : null}
        </div>
      </div>
    </article>
  );
}
