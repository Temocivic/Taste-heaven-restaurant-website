import { useState } from 'react';
import { t } from '../lib/i18n';
import { Link, useSearchParams } from 'react-router-dom';
import { Details, isUpcoming, ReservationActions } from '../components/ReservationCard';
import { Field, SubmitButton, useForm, useSEO } from '../components/ui';
import { useAuth } from '../context';
import { api } from '../lib/api';
import { BOOKING_ERRORS } from '../lib/api/types';
import type { Reservation } from '../lib/types';
import { isEmail } from '../lib/validation';

export default function Manage() {
  useSEO(t('Manage a reservation'), t('View, change or cancel your TASTE HEAVEN reservation.'), true);
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [found, setFound] = useState<Reservation | null>(null);
  const [missing, setMissing] = useState(false);
  const f = useForm({ code: params.get('code') ?? '', email: '' },
    (v) => ({ ...(v.code.trim().length === 8 ? {} : { code: t("The reference has 8 characters.") }), ...(isEmail(v.email) ? {} : { email: t("Enter the email used for the booking.") }) }),
    async (v) => { const r = await api.findReservation(v.code, v.email); setFound(r); setMissing(!r); });

  return (
    <div className="wrap max-w-2xl pb-24 pt-32">
      <h1 className="h-section">{t("Manage a reservation")}</h1>
      <p className="lede mt-4">{t("Enter your reference and the email you booked with.")}</p>
      {user && <p className="mt-3"><Link to="/profile" className="link">{t("Or see all reservations in your profile")}</Link></p>}
      <form onSubmit={f.onSubmit} noValidate className="mt-10 grid gap-5 sm:grid-cols-2">
        <Field label={t("Booking reference")} error={f.errors.code}><input className="uppercase tracking-widest" maxLength={8} autoComplete="off" {...f.bind('code')} /></Field>
        <Field label={t("Email")} error={f.errors.email}><input type="email" autoComplete="email" {...f.bind('email')} /></Field>
        <SubmitButton busy={f.busy} className="justify-self-start">{t("Find reservation")}</SubmitButton>
      </form>
      {missing && <p role="alert" className="error-text mt-6">{t(BOOKING_ERRORS.NOT_FOUND)}</p>}
      {found && (
        <section className="mt-12" aria-live="polite">
          <Details r={found} />
          <div className="mt-6"><ReservationActions key={found.code + found.status} r={found} onChanged={setFound} /></div>
          {!isUpcoming(found) && <p className="muted mt-5">{t("This reservation can no longer be changed online.")}{' '}<Link to="/reservations" className="link">{t("Make a new booking")}</Link>.</p>}
        </section>
      )}
    </div>
  );
}
