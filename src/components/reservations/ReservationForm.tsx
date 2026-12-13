'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { CONTROL_LARGE_CLASS, Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Input, Textarea } from '@/components/ui/Input';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError, api } from '@/lib/http/client';

type FieldName = 'name' | 'phone' | 'email' | 'travellers' | 'preferredDate' | 'message' | 'consent';
type FieldErrorMap = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = ['name', 'phone', 'email', 'travellers', 'preferredDate', 'message', 'consent'];

/** Mirrors the server's rules for instant feedback; the server re-validates everything. */
const PHONE_PATTERN = /^\+?[\d\s()/.-]{6,32}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const KNOWN_ERROR_KEYS = new Set([
  'required',
  'tooLong',
  'invalidPhone',
  'invalidEmail',
  'invalidTravellers',
  'invalidDate',
  'consentRequired',
  'invalidTrip',
  'notEnoughSeats',
]);

/**
 * The public reservation request form.
 *
 * Deliberately short and forgiving for an older audience: large controls, a visible
 * label on every field, only name, phone, number of travellers and consent are
 * required, errors are written out in full under the field and summarised at the
 * top, and focus moves to the first problem. Submitting sends a request — it never
 * takes a payment or holds a seat; the office confirms by phone or e-mail.
 */
export function ReservationForm({
  locale,
  tripSlug,
  showPreferredDate,
  maxTravellers = 50,
}: {
  locale: Locale;
  tripSlug?: string;
  /** General enquiries ask for a date; a trip enquiry already has its dates. */
  showPreferredDate: boolean;
  maxTravellers?: number;
}) {
  const t = useTranslations('reservation.form');
  const tErrors = useTranslations('reservation.errors');
  const tSuccess = useTranslations('reservation.success');

  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<FieldErrorMap>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const errorText = (key: string) => (KNOWN_ERROR_KEYS.has(key) ? tErrors(key) : tErrors('required'));

  function focusFirstError(map: FieldErrorMap) {
    const first = FIELD_ORDER.find((name) => map[name]);
    if (!first) return;
    const element = formRef.current?.elements.namedItem(first);
    if (element instanceof HTMLElement) element.focus();
  }

  function validate(data: FormData): FieldErrorMap {
    const map: FieldErrorMap = {};
    const name = String(data.get('name') ?? '').trim();
    const phone = String(data.get('phone') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const travellers = Number(data.get('travellers'));

    if (name.length < 2) map.name = tErrors('required');
    if (!phone) map.phone = tErrors('required');
    else if (!PHONE_PATTERN.test(phone) || phone.replace(/\D/g, '').length < 6) map.phone = tErrors('invalidPhone');
    if (email && !EMAIL_PATTERN.test(email)) map.email = tErrors('invalidEmail');
    if (!Number.isInteger(travellers) || travellers < 1 || travellers > maxTravellers) {
      map.travellers = tErrors('invalidTravellers');
    }
    if (data.get('consent') !== 'on') map.consent = tErrors('consentRequired');
    return map;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const data = new FormData(event.currentTarget);
    const clientErrors = validate(data);
    setFormError(null);
    setErrors(clientErrors);

    if (Object.keys(clientErrors).length > 0) {
      setFormError(t('errorSummary'));
      focusFirstError(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/reservations', {
        tripSlug: tripSlug ?? '',
        name: data.get('name'),
        phone: data.get('phone'),
        email: data.get('email') ?? '',
        travellers: Number(data.get('travellers')),
        preferredDate: data.get('preferredDate') ?? '',
        message: data.get('message') ?? '',
        consent: true,
        locale,
        website: data.get('website') ?? '',
      });
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      if (!(error instanceof ApiClientError)) {
        setFormError(t('generic'));
      } else if (error.details) {
        const map: FieldErrorMap = {};
        for (const [field, messages] of Object.entries(error.details)) {
          if (FIELD_ORDER.includes(field as FieldName) && messages[0]) {
            map[field as FieldName] = errorText(messages[0]);
          }
        }
        setErrors(map);
        setFormError(t('errorSummary'));
        focusFirstError(map);
      } else {
        const byCode: Partial<Record<string, string>> = {
          NETWORK_ERROR: t('network'),
          RATE_LIMITED: t('rateLimited'),
          TRIP_NOT_BOOKABLE: t('tripNotBookable'),
          TRIP_NOT_FOUND: t('tripNotFound'),
        };
        if (error.code === 'RESERVATIONS_UNAVAILABLE') {
          // The office closed while the form was open: reload to show the notice.
          window.location.reload();
          return;
        }
        setFormError(byCode[error.code] ?? t('generic'));
      }
      summaryRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-lg border-2 border-success/40 bg-surface p-6 shadow-card sm:p-8" role="status">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-success text-white">
            <Icon name="check" size={26} />
          </span>
          <div>
            <h2 className="text-h2 font-display font-semibold">{tSuccess('title')}</h2>
            <p className="mt-3 text-body-lg">{tSuccess('body')}</p>
            <p className="mt-3 text-body text-ink-soft">{tSuccess('next')}</p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button as={Link} href="/trips" variant="primary">
            {tSuccess('moreTrips')}
          </Button>
          <Button as={Link} href="/" variant="outline">
            {tSuccess('backHome')}
          </Button>
        </div>
      </div>
    );
  }

  const control = CONTROL_LARGE_CLASS;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      <div ref={summaryRef} tabIndex={-1} className="outline-none empty:hidden">
        {formError ? <Alert tone="danger">{formError}</Alert> : null}
      </div>

      <p className="text-body-sm text-ink-soft">
        <span className="text-danger" aria-hidden>
          *
        </span>{' '}
        = {t('required')}
      </p>

      <fieldset className="flex flex-col gap-6">
        <legend className="mb-4 text-h3 font-display font-semibold text-secondary">{t('legendPerson')}</legend>

        <Field size="large" label={t('name')} required error={errors.name}>
          {(props) => <Input {...props} name="name" autoComplete="name" maxLength={120} className={control} />}
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field size="large" label={t('phone')} hint={t('phoneHint')} required error={errors.phone}>
            {(props) => (
              <Input {...props} name="phone" type="tel" inputMode="tel" autoComplete="tel" className={control} />
            )}
          </Field>

          <Field size="large" label={t('email')} hint={t('emailHint')} error={errors.email}>
            {(props) => (
              <Input {...props} name="email" type="email" autoComplete="email" maxLength={254} className={control} />
            )}
          </Field>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-6">
        <legend className="mb-4 text-h3 font-display font-semibold text-secondary">{t('legendTrip')}</legend>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field size="large" label={t('travellers')} required error={errors.travellers}>
            {(props) => (
              <Input
                {...props}
                name="travellers"
                type="number"
                inputMode="numeric"
                min={1}
                max={maxTravellers}
                defaultValue={2}
                className={control}
              />
            )}
          </Field>

          {showPreferredDate ? (
            <Field size="large" label={t('preferredDate')} hint={t('preferredDateHint')} error={errors.preferredDate}>
              {(props) => <Input {...props} name="preferredDate" type="date" className={control} />}
            </Field>
          ) : null}
        </div>

        <Field size="large" label={t('message')} hint={t('messageHint')} error={errors.message}>
          {(props) => <Textarea {...props} name="message" rows={5} maxLength={2000} className={control} />}
        </Field>
      </fieldset>

      {/* Honeypot: hidden from people and assistive technology, tempting to bots. */}
      <div aria-hidden className="absolute -start-[9999px] size-px overflow-hidden">
        <label>
          {t('honeypot')}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <label
          className={
            'flex cursor-pointer items-start gap-4 rounded-md border-2 bg-surface p-4 ' +
            (errors.consent ? 'border-danger' : 'border-sand')
          }
        >
          <input
            type="checkbox"
            name="consent"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? 'consent-error' : undefined}
            className="mt-1 size-6 shrink-0 accent-primary"
          />
          <span className="text-body">
            {t('consent')}
            <span className="ms-1 text-danger" aria-hidden>
              *
            </span>
          </span>
        </label>
        {errors.consent ? (
          <p id="consent-error" className="text-body-sm font-semibold text-danger">
            {errors.consent}
          </p>
        ) : null}
      </div>

      <div>
        <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full sm:w-auto">
          <Icon name="mail" size={22} />
          {submitting ? t('submitting') : t('submit')}
        </Button>
      </div>
    </form>
  );
}
