import nodemailer from 'nodemailer';
import { BRAND } from '../../src/lib/config';
import { formatDate, formatTime } from '../../src/lib/format';
import { translate } from '../../src/lib/i18n';
import type { ReservationStatus } from '../../src/lib/types';
import { config } from '../config/env';
import type { ReservationDoc } from '../models';

const transport = config.smtpUrl ? nodemailer.createTransport(config.smtpUrl) : null;
export const emailEnabled = !!transport;

/** Sends in the background: a mail outage must never undo a booking. */
export function send(to: string, subject: string, text: string, replyTo?: string) {
  if (!transport || !to) return;
  transport.sendMail({ from: config.mailFrom, to, subject, replyTo, text: `${text}\n\n${BRAND.name}\n${BRAND.tagline}` })
    .catch((e: Error) => console.error(`Email "${subject}" to ${to} failed: ${e.message}`));
}

const HEADLINE: Partial<Record<ReservationStatus, string>> = {
  confirmed: 'Your table is confirmed', pending: 'We received your request and will confirm it shortly',
  cancelled: 'Your reservation is cancelled', rejected: 'We are unable to take this booking',
};
export function sendReservation(r: ReservationDoc) {
  const headline = HEADLINE[r.status];
  if (!headline) return;
  const l = r.lang === 'ar' ? 'ar' : 'en', tr = (key: string, vars?: Record<string, string | number>) => translate(l, key, vars);
  send(r.email, `${tr(headline)} (${r.code})`, `${tr('Dear {name},', { name: r.name })}\n\n${tr(headline)}.\n\n${tr('{date} at {time}', { date: formatDate(r.date, 'long', l), time: formatTime(r.time, l) })}\n${tr('Guests')}: ${r.party_size}\n${tr('Reference')}: ${r.code}\n\n${tr('View, change or cancel')}: ${config.appUrl}/reservations/manage?code=${r.code}`);
}
