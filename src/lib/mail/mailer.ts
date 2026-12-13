import 'server-only';

import nodemailer, { type Transporter } from 'nodemailer';

import { env } from '@/config/env';
import { SITE } from '@/config/site';

/**
 * Outgoing mail over SMTP, configured only through the environment (CLAUDE.md §31).
 *
 * Credentials never live in the database or the code. When `SMTP_HOST` is unset,
 * mail is simply off: `isMailConfigured()` is false and callers skip sending.
 */

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

let transporter: Transporter | null = null;

export function isMailConfigured(): boolean {
  return Boolean(env.SMTP_HOST);
}

/** The address mail is sent from — also the last-resort recipient for notifications. */
export function senderAddress(): string {
  return env.MAIL_FROM || (env.SMTP_USER ? `"${SITE.name}" <${env.SMTP_USER}>` : `"${SITE.name}" <no-reply@localhost>`);
}

export function mailboxOfSender(): string {
  return env.SMTP_USER ?? '';
}

function getTransporter(): Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      // Port 465 is implicit TLS; 587 and 25 upgrade with STARTTLS.
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? '' } : undefined,
      // Messages are built from our own strings only: never read files or URLs.
      disableFileAccess: true,
      disableUrlAccess: true,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }
  return transporter;
}

/** Sends one message. Throws on failure — callers decide whether that matters. */
export async function sendMail(message: MailMessage): Promise<void> {
  if (!isMailConfigured()) throw new Error('Mail is not configured (SMTP_HOST is unset)');

  await getTransporter().sendMail({
    from: senderAddress(),
    to: message.to,
    replyTo: message.replyTo,
    // A header value must never contain a line break.
    subject: message.subject.replace(/[\r\n]+/g, ' ').slice(0, 200),
    text: message.text,
    html: message.html,
  });
}
