'use client';

import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import { BilingualField } from './BilingualField';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Checkbox, Input, Select } from '@/components/ui/Input';
import { ApiClientError, api } from '@/lib/http/client';
import { cn } from '@/lib/utils/cn';
import {
  ISO_WEEKDAYS,
  RESERVATION_MODES,
  REVIEW_PLATFORM_NAME,
  REVIEW_PLATFORMS,
  type ReservationSettings,
  type ReviewPlatform,
  type SiteSettings,
} from '@/modules/settings/settings.types';

/** Offered in the timezone picker; any other valid IANA zone already saved is kept and shown too. */
const COMMON_TIMEZONES = ['Africa/Cairo', 'Europe/Berlin', 'Europe/Vienna', 'Europe/Zurich', 'Europe/London', 'UTC'];

/**
 * Site settings.
 *
 * Everything here is read by the public site at render time, so a save is visible
 * immediately — no rebuild, no cache to bust. The WhatsApp number in particular is
 * the single source for the floating button and every reservation CTA.
 */
export function SettingsForm({
  settings,
  defaultTimezone,
  acceptingNow,
  mailConfigured,
}: {
  settings: SiteSettings;
  /** The deployment's `SITE_TIMEZONE`, used when the timezone setting is empty. */
  defaultTimezone: string;
  /** Whether requests are accepted right now under the *saved* settings. */
  acceptingNow: boolean;
  /** Whether the server has SMTP configured; the address field is still editable without it. */
  mailConfigured: boolean;
}) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('admin.settings');

  const [state, setState] = useState(settings);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [testState, setTestState] = useState<{ pending: boolean; tone?: 'success' | 'danger'; text?: string }>({
    pending: false,
  });

  async function sendTestEmail() {
    if (state.notificationEmail !== settings.notificationEmail) {
      setTestState({ pending: false, tone: 'danger', text: t('reservation.notifyTestSaveFirst') });
      return;
    }
    setTestState({ pending: true });
    try {
      const result = await api.post<{ to: string }>('/api/settings/test-email', {});
      setTestState({ pending: false, tone: 'success', text: t('reservation.notifyTestSent', { to: result.to }) });
    } catch (caught) {
      setTestState({
        pending: false,
        tone: 'danger',
        text: caught instanceof ApiClientError ? caught.message : t('genericError'),
      });
    }
  }

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setState((current) => ({ ...current, [key]: value }));

  const setReservation = <K extends keyof ReservationSettings>(key: K, value: ReservationSettings[K]) =>
    setState((current) => ({ ...current, reservation: { ...current.reservation, [key]: value } }));

  const setPlatform = (platform: ReviewPlatform, patch: Partial<SiteSettings['reviewPlatforms'][ReviewPlatform]>) =>
    setState((current) => ({
      ...current,
      reviewPlatforms: {
        ...current.reviewPlatforms,
        [platform]: { ...current.reviewPlatforms[platform], ...patch },
      },
    }));

  // 1 January 2024 was a Monday, so day N of that week is ISO weekday N.
  const weekdayName = (day: number) =>
    new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, day)));

  const timezoneOptions = COMMON_TIMEZONES.includes(state.reservation.timezone) || !state.reservation.timezone
    ? COMMON_TIMEZONES
    : [state.reservation.timezone, ...COMMON_TIMEZONES];

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    try {
      const saved = await api.put<SiteSettings>('/api/settings', {
        companyName: state.companyName,
        tagline: state.tagline,
        about: state.about,
        whatsappNumber: state.whatsappNumber,
        whatsappMessage: state.whatsappMessage,
        contactPhone: state.contactPhone,
        contactEmail: state.contactEmail,
        notificationEmail: state.notificationEmail,
        address: state.address,
        workingHours: state.workingHours,
        mapUrl: state.mapUrl,
        seoTitle: state.seoTitle,
        seoDescription: state.seoDescription,
        reservation: state.reservation,
        reviewPlatforms: state.reviewPlatforms,
      });

      setState(saved);
      setSuccess(t('savedNotice'));
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setError(caught.message);
        if (caught.details) {
          setFieldErrors(
            Object.fromEntries(
              Object.entries(caught.details).map(([key, messages]) => [key, messages[0] ?? '']),
            ),
          );
        }
      } else {
        setError(t('genericError'));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-6 pb-24">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <Section title={t('sections.company.title')}>
        <BilingualField
          label={t('fields.companyName')}
          value={state.companyName}
          onChange={(value) => set('companyName', value)}
          error={fieldErrors.companyName}
        />

        <BilingualField
          label={t('fields.tagline')}
          value={state.tagline}
          onChange={(value) => set('tagline', value)}
          hint={t('fields.taglineHint')}
          error={fieldErrors.tagline}
        />

        <BilingualField
          label={t('fields.about')}
          multiline
          rows={6}
          value={state.about}
          onChange={(value) => set('about', value)}
          hint={t('fields.aboutHint')}
          error={fieldErrors.about}
        />
      </Section>

      <Section title={t('sections.whatsapp.title')} description={t('sections.whatsapp.description')}>
        <Field
          label={t('fields.whatsappNumber')}
          hint={t('fields.whatsappNumberHint')}
          error={fieldErrors.whatsappNumber}
        >
          {(props) => (
            <Input
              {...props}
              dir="ltr"
              value={state.whatsappNumber}
              onChange={(event) => set('whatsappNumber', event.target.value)}
              placeholder="+20 101 275 2911"
              inputMode="tel"
            />
          )}
        </Field>

        <BilingualField
          label={t('fields.whatsappMessage')}
          multiline
          rows={2}
          value={state.whatsappMessage}
          onChange={(value) => set('whatsappMessage', value)}
          hint={t('fields.whatsappMessageHint')}
          error={fieldErrors.whatsappMessage}
        />
      </Section>

      <Section title={t('sections.contact.title')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('fields.phone')} error={fieldErrors.contactPhone}>
            {(props) => (
              <Input
                {...props}
                dir="ltr"
                value={state.contactPhone}
                onChange={(event) => set('contactPhone', event.target.value)}
                inputMode="tel"
              />
            )}
          </Field>

          <Field label={t('fields.email')} error={fieldErrors.contactEmail}>
            {(props) => (
              <Input
                {...props}
                dir="ltr"
                type="email"
                value={state.contactEmail}
                onChange={(event) => set('contactEmail', event.target.value)}
              />
            )}
          </Field>
        </div>

        <BilingualField
          label={t('fields.address')}
          value={state.address}
          onChange={(value) => set('address', value)}
          error={fieldErrors.address}
        />

        <BilingualField
          label={t('fields.workingHours')}
          value={state.workingHours}
          onChange={(value) => set('workingHours', value)}
          error={fieldErrors.workingHours}
        />

        <Field label={t('fields.mapUrl')} hint={t('fields.mapUrlHint')} error={fieldErrors.mapUrl}>
          {(props) => (
            <Input
              {...props}
              dir="ltr"
              value={state.mapUrl}
              onChange={(event) => set('mapUrl', event.target.value)}
              placeholder="https://maps.google.com/…"
            />
          )}
        </Field>
      </Section>

      <Section
        id="reservation"
        title={t('sections.reservation.title')}
        description={t('sections.reservation.description')}
      >
        <p className="flex items-center gap-2 text-body-sm font-semibold text-secondary">
          <span aria-hidden className={cn('size-3 rounded-full', acceptingNow ? 'bg-success' : 'bg-danger')} />
          {t('reservation.statusNow', {
            state: acceptingNow ? t('reservation.stateOpen') : t('reservation.stateClosed'),
          })}
        </p>

        <div className="flex flex-col gap-3 rounded-md border border-sand bg-surface-cool p-4">
          <h3 className="text-body-sm font-bold text-secondary">{t('reservation.notifyTitle')}</h3>
          {!mailConfigured ? <Alert tone="warning">{t('reservation.notifyNotConfigured')}</Alert> : null}
          <Field
            label={t('reservation.notifyEmail')}
            hint={t('reservation.notifyEmailHint')}
            error={fieldErrors.notificationEmail}
          >
            {(props) => (
              <Input
                {...props}
                type="email"
                autoComplete="email"
                value={state.notificationEmail}
                onChange={(event) => set('notificationEmail', event.target.value)}
                placeholder={state.contactEmail || 'info@…'}
              />
            )}
          </Field>
          {mailConfigured ? (
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={sendTestEmail}
                disabled={testState.pending}
                className="self-start"
              >
                <Icon name="mail" size={16} />
                {testState.pending ? t('reservation.notifyTesting') : t('reservation.notifyTest')}
              </Button>
              {testState.text ? <Alert tone={testState.tone}>{testState.text}</Alert> : null}
            </div>
          ) : null}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-caption font-semibold text-secondary">{t('reservation.mode')}</legend>
          {RESERVATION_MODES.map((mode) => (
            <label
              key={mode}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors duration-150',
                state.reservation.mode === mode ? 'border-primary bg-surface-warm' : 'border-sand bg-surface hover:border-primary-muted',
              )}
            >
              <input
                type="radio"
                name="reservation-mode"
                value={mode}
                checked={state.reservation.mode === mode}
                onChange={() => setReservation('mode', mode)}
                className="mt-1 size-4 shrink-0 accent-primary"
              />
              <span>
                <span className="block text-body-sm font-semibold text-secondary">{t(`reservation.modes.${mode}`)}</span>
                <span className="block text-caption text-ink-soft">{t(`reservation.modeHints.${mode}`)}</span>
              </span>
            </label>
          ))}
          {fieldErrors['reservation.mode'] ? (
            <p className="text-caption font-semibold text-danger">{fieldErrors['reservation.mode']}</p>
          ) : null}
        </fieldset>

        {state.reservation.mode === 'SCHEDULED' ? (
          <div className="flex flex-col gap-5 rounded-md border border-sand bg-surface-sunk p-4">
            <fieldset>
              <legend className="mb-2 text-caption font-semibold text-secondary">{t('reservation.days')}</legend>
              <div className="flex flex-wrap gap-2">
                {ISO_WEEKDAYS.map((day) => {
                  const checked = state.reservation.days.includes(day);
                  return (
                    <label
                      key={day}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-body-sm font-semibold',
                        checked ? 'border-secondary bg-secondary text-white' : 'border-sand bg-surface text-secondary',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setReservation(
                            'days',
                            checked
                              ? state.reservation.days.filter((value) => value !== day)
                              : [...state.reservation.days, day].sort((a, b) => a - b),
                          )
                        }
                        className="size-4 accent-primary"
                      />
                      {weekdayName(day)}
                    </label>
                  );
                })}
              </div>
              {fieldErrors['reservation.days'] ? (
                <p className="mt-2 text-caption font-semibold text-danger">{fieldErrors['reservation.days']}</p>
              ) : null}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('reservation.startTime')} hint={t('reservation.timeHint')} error={fieldErrors['reservation.startTime']}>
                {(props) => (
                  <Input
                    {...props}
                    type="time"
                    step={300}
                    value={state.reservation.startTime}
                    onChange={(event) => setReservation('startTime', event.target.value)}
                  />
                )}
              </Field>
              <Field label={t('reservation.endTime')} error={fieldErrors['reservation.endTime']}>
                {(props) => (
                  <Input
                    {...props}
                    type="time"
                    step={300}
                    value={state.reservation.endTime}
                    onChange={(event) => setReservation('endTime', event.target.value)}
                  />
                )}
              </Field>
            </div>

            <Field label={t('reservation.timezone')} hint={t('reservation.timezoneHint')} error={fieldErrors['reservation.timezone']}>
              {(props) => (
                <Select
                  {...props}
                  value={state.reservation.timezone}
                  onChange={(event) => setReservation('timezone', event.target.value)}
                >
                  <option value="">{t('reservation.timezoneDefault', { zone: defaultTimezone })}</option>
                  {timezoneOptions.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        ) : null}

        {state.reservation.mode !== 'ALWAYS_OPEN' ? (
          <BilingualField
            label={t('reservation.message')}
            multiline
            rows={3}
            value={state.reservation.unavailableMessage}
            onChange={(value) => setReservation('unavailableMessage', value)}
            hint={t('reservation.messageHint')}
            error={fieldErrors['reservation.unavailableMessage.de'] ?? fieldErrors['reservation.unavailableMessage.en']}
          />
        ) : null}
      </Section>

      <Section id="reviews" title={t('sections.reviews.title')} description={t('sections.reviews.description')}>
        {REVIEW_PLATFORMS.map((platform) => {
          const entry = state.reviewPlatforms[platform];
          const name = REVIEW_PLATFORM_NAME[platform];
          const urlError = fieldErrors[`reviewPlatforms.${platform}.url`];
          return (
            <div key={platform} className="flex flex-col gap-3 rounded-md border border-sand p-4">
              <h3 className="text-body font-bold text-secondary">{name}</h3>
              <Checkbox
                label={t('reviews.enabled')}
                checked={entry.enabled}
                onChange={(event) => setPlatform(platform, { enabled: event.target.checked })}
              />
              <Field label={t('reviews.url', { platform: name })} hint={t('reviews.urlHint', { platform: name })} error={urlError}>
                {(props) => (
                  <Input
                    {...props}
                    type="url"
                    inputMode="url"
                    value={entry.url}
                    onChange={(event) => setPlatform(platform, { url: event.target.value })}
                    placeholder={platform === 'tripadvisor' ? t('reviews.placeholderTripadvisor') : t('reviews.placeholderHolidaycheck')}
                  />
                )}
              </Field>
              {entry.url && !urlError && /^https:\/\//.test(entry.url) ? (
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 self-start text-caption font-semibold text-primary-dark hover:underline"
                >
                  <Icon name="external" size={14} />
                  {t('reviews.preview')}
                </a>
              ) : null}
            </div>
          );
        })}
      </Section>

      <Section title={t('sections.seo.title')} description={t('sections.seo.description')}>
        <BilingualField
          label={t('fields.seoTitle')}
          value={state.seoTitle}
          onChange={(value) => set('seoTitle', value)}
          error={fieldErrors.seoTitle}
        />

        <BilingualField
          label={t('fields.seoDescription')}
          multiline
          rows={3}
          value={state.seoDescription}
          onChange={(value) => set('seoDescription', value)}
          error={fieldErrors.seoDescription}
        />
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-60 border-t border-sand bg-surface/95 backdrop-blur-sm lg:ps-64">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-5 py-3 sm:px-8">
          <Button type="submit" size="sm" disabled={pending}>
            <Icon name="check" size={16} />
            {pending ? t('saving') : t('save')}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 rounded-lg border border-sand bg-surface p-5 shadow-hairline sm:p-6">
      <h2 className="text-h3 font-bold text-secondary">{title}</h2>
      {description ? <p className="mt-1 text-caption text-ink-soft">{description}</p> : null}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}
