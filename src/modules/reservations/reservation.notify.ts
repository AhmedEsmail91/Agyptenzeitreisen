import 'server-only';

import { env } from '@/config/env';
import { AppError } from '@/lib/http/errors';
import { isMailConfigured, mailboxOfSender, sendMail } from '@/lib/mail/mailer';
import { canonicalUrl } from '@/lib/seo/metadata';
import { getSiteSettingsForAdmin } from '@/modules/settings/settings.service';
import type { ReservationRequest } from './reservation.types';

/**
 * E-mail to the office when a reservation request arrives (CLAUDE.md §31).
 *
 * Runs after the customer already has their answer (`after()` in the controller):
 * a slow or failing mail server must never delay or fail a request, which is safely
 * stored and visible in the dashboard inbox either way.
 */

const APP_URL = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');

/** Configured recipient → public contact e-mail → the mailer's own mailbox. */
async function resolveRecipient(): Promise<string> {
  const settings = await getSiteSettingsForAdmin();
  return settings.notificationEmail || settings.contactEmail || mailboxOfSender();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const LANGUAGE_NAME: Record<ReservationRequest['locale'], string> = { de: 'Deutsch', en: 'Englisch' };

function buildMessage(reservation: ReservationRequest) {
  const tripLabel = reservation.tripTitle || 'Allgemeine Anfrage';
  const inboxUrl = `${APP_URL}/admin/reservations?status=NEW`;
  const tripUrl = reservation.tripSlug
    ? canonicalUrl({ pathname: '/trips/[slug]', params: { slug: reservation.tripSlug } }, 'de')
    : '';

  const rows: [string, string][] = [
    ['Reise', tripLabel],
    ['Name', reservation.name],
    ['Telefon', reservation.phone],
    ['E-Mail', reservation.email || '—'],
    ['Reisende', String(reservation.travellers)],
    ...(reservation.preferredDate ? ([['Wunschtermin', reservation.preferredDate]] as [string, string][]) : []),
    ['Sprache', LANGUAGE_NAME[reservation.locale]],
  ];

  const text = [
    'Neue Reservierungsanfrage über die Webseite.',
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    'Nachricht:',
    reservation.message || '—',
    '',
    tripUrl ? `Reiseseite: ${tripUrl}` : '',
    `Im Dashboard bearbeiten: ${inboxUrl}`,
    reservation.email ? '' : 'Hinweis: Der Kunde hat keine E-Mail-Adresse angegeben – bitte telefonisch melden.',
  ]
    .filter((line, index, lines) => line !== '' || lines[index - 1] !== '')
    .join('\n');

  const telHref = `tel:${reservation.phone.replace(/[^\d+]/g, '')}`;
  const html = `<!doctype html>
<html lang="de"><body style="margin:0;padding:24px;background:#faf7f5;font-family:Arial,Helvetica,sans-serif;color:#0c1631">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e6e1e2;border-radius:8px;overflow:hidden">
    <div style="background:#042370;color:#fff4ec;padding:16px 24px;font-size:18px;font-weight:bold">Neue Reservierungsanfrage</div>
    <div style="padding:24px">
      <table style="border-collapse:collapse;width:100%;font-size:16px">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:6px 12px 6px 0;color:#4a4d5f;white-space:nowrap;vertical-align:top">${escapeHtml(label)}</td><td style="padding:6px 0;font-weight:bold">${
                label === 'Telefon'
                  ? `<a href="${escapeHtml(telHref)}" style="color:#042370">${escapeHtml(value)}</a>`
                  : escapeHtml(value)
              }</td></tr>`,
          )
          .join('\n        ')}
      </table>
      <p style="margin:20px 0 6px;color:#4a4d5f">Nachricht</p>
      <p style="margin:0;white-space:pre-line;font-size:16px">${escapeHtml(reservation.message || '—')}</p>
      <p style="margin:28px 0 0">
        <a href="${escapeHtml(inboxUrl)}" style="display:inline-block;background:#fe5b02;color:#042370;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:6px">Im Dashboard öffnen</a>
      </p>
      ${reservation.email ? '' : '<p style="margin:16px 0 0;color:#8a5a1f">Der Kunde hat keine E-Mail-Adresse angegeben – bitte telefonisch melden.</p>'}
    </div>
  </div>
</body></html>`;

  return {
    subject: `Neue Reservierungsanfrage: ${reservation.name} – ${tripLabel}`,
    text,
    html,
    // "Reply" in the mail program goes straight to the customer.
    replyTo: reservation.email || undefined,
  };
}

/** Never throws: a failure is logged, the request is already safe in the inbox. */
export async function notifyNewReservation(reservation: ReservationRequest): Promise<void> {
  if (!isMailConfigured()) return;

  try {
    const to = await resolveRecipient();
    if (!to) {
      console.warn('[reservation.notify] no recipient configured — skipped');
      return;
    }
    await sendMail({ to, ...buildMessage(reservation) });
  } catch (error) {
    console.error('[reservation.notify] could not send the notification for', reservation.id, error);
  }
}

/** For the "send test e-mail" button: same path, a clearly marked sample. */
export async function sendTestNotification(): Promise<{ to: string }> {
  if (!isMailConfigured()) {
    throw new AppError('MAIL_NOT_CONFIGURED', 'E-mail is not set up on the server (SMTP_HOST is missing).', 409);
  }

  const to = await resolveRecipient();
  if (!to) {
    throw new AppError('MAIL_NOT_CONFIGURED', 'Enter a notification e-mail address first.', 409);
  }

  const now = new Date().toISOString();
  const message = buildMessage({
    id: 'test',
    tripId: null,
    tripSlug: '',
    tripTitle: 'TEST – keine echte Anfrage',
    name: 'Test',
    email: '',
    phone: '+49 30 1234567',
    travellers: 2,
    preferredDate: '',
    message: 'Dies ist eine Test-E-Mail aus den Einstellungen. Wenn Sie sie lesen, funktioniert die Benachrichtigung.',
    locale: 'de',
    status: 'NEW',
    adminNote: '',
    createdAt: now,
    updatedAt: now,
  });

  try {
    await sendMail({ to, ...message, subject: `[Test] ${message.subject}` });
  } catch (error) {
    console.error('[reservation.notify] test e-mail failed', error);
    const code = (error as { responseCode?: number; code?: string }).responseCode ?? (error as { code?: string }).code;
    throw new AppError(
      'MAIL_FAILED',
      `The test e-mail could not be sent${code ? ` (${code})` : ''}. Check SMTP_HOST, SMTP_USER and the app password.`,
      500,
    );
  }

  return { to };
}
