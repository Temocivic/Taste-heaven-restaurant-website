import { useState } from 'react';
import { t } from '../lib/i18n';
import { Link, useNavigate } from 'react-router-dom';
import { WhenPicker, type When } from '../components/Booking';
import { HoursList } from '../components/Layout';
import { Field, SubmitButton, useForm, useSEO } from '../components/ui';
import { useAuth, useSite, useToast } from '../context';
import { api } from '../lib/api';
import { BOOKING_ERRORS } from '../lib/api/types';
import { contactErrors } from '../lib/validation';

const takePlan = () => { try { const p = sessionStorage.getItem('th.plan') ?? ''; sessionStorage.removeItem('th.plan'); return p; } catch { return ''; } };
export const rememberBooking = (code: string, email: string) => { try { sessionStorage.setItem('th.booking', JSON.stringify({ code, email })); } catch { /* optional */ } };

export default function Reservations() {
  useSEO(t('Reservations'), t('Book a table at TASTE HEAVEN. Choose your date, time, party size and seating.'));
  const { user, loading } = useAuth();
  const { info } = useSite();
  if (loading) return <div className="min-h-svh" />;
  return (
    <div className="wrap pb-24 pt-32">
      <h1 className="h-section">{t("Book a table")}</h1>
      <p className="lede mt-4">{t("Tables are held for")}{' '}{info.dining_minutes / 60}{' '}{t("hours. Parties of more than")}{' '}{info.auto_confirm_max_party}{' '}{t("are confirmed by our team.")}</p>
      <div className="mt-12 grid gap-14 lg:grid-cols-[1fr_19rem]">
        <BookingForm key={user?.id ?? 'guest'} />
        <aside>
          <h2 className="h-card mb-4">{t("Opening hours")}</h2>
          <HoursList />
          <p className="muted mt-6 text-sm">{t("Already booked?")}{' '}<Link to="/reservations/manage" className="link">{t("Change or cancel a reservation")}</Link>.</p>
        </aside>
      </div>
    </div>
  );
}

function BookingForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [when, setWhen] = useState<When>({ date: '', time: '', party_size: 2, seating: 'any' });
  const [version, setVersion] = useState(0);
  const [timeError, setTimeError] = useState('');
  const f = useForm(
    { name: user?.profile.full_name ?? '', email: user?.email ?? '', phone: user?.profile.phone ?? '', occasion: '', requests: [user?.profile.dietary_notes, takePlan()].filter(Boolean).join('\n') },
    (v) => {
      const e = contactErrors(v);
      setTimeError(when.time ? '' : t("Choose a date and time above."));
      if (!when.time) e.time = 'missing';
      return e;
    },
    async (v) => {
      try {
        const r = await api.book({ ...v, ...when });
        rememberBooking(r.code, r.email);
        navigate(`/reservations/confirmation/${r.code}`);
      } catch (err) {
        if ((err as Error).message === t(BOOKING_ERRORS.SLOT_TAKEN)) { setWhen((w) => ({ ...w, time: '' })); setVersion((n) => n + 1); }
        toast((err as Error).message, true);
      }
    },
  );
  return (
    <form onSubmit={f.onSubmit} noValidate className="space-y-12">
      <fieldset>
        <legend className="h-card mb-5">{t("Your evening")}</legend>
        <WhenPicker value={when} onChange={(w) => { setWhen(w); setTimeError(''); }} version={version} error={timeError} />
      </fieldset>
      <fieldset>
        <legend className="h-card mb-5">{t("Your details")}</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("Full name")} error={f.errors.name} className="sm:col-span-2"><input autoComplete="name" maxLength={120} {...f.bind('name')} /></Field>
          <Field label={t("Email")} error={f.errors.email}><input type="email" autoComplete="email" {...f.bind('email')} /></Field>
          <Field label={t("Phone")} error={f.errors.phone}><input type="tel" autoComplete="tel" maxLength={30} {...f.bind('phone')} /></Field>
          <Field label={t("Occasion (optional)")} className="sm:col-span-2">
            <select {...f.bind('occasion')}><option value="">{t("None")}</option>{['Birthday', 'Anniversary', 'Business dinner', 'Celebration'].map((o) => <option key={o} value={o}>{t(o)}</option>)}</select>
          </Field>
          <Field label={t("Special requests (optional)")} hint={t("Allergies, access needs, a surprise we should keep quiet.")} className="sm:col-span-2"><textarea maxLength={1000} {...f.bind('requests')} /></Field>
        </div>
      </fieldset>
      <SubmitButton busy={f.busy} className="w-full sm:w-auto">{t("Reserve this table")}</SubmitButton>
      {!user && <p className="muted text-sm"><Link to="/account" state={{ from: '/reservations' }} className="link">{t("Sign in")}</Link>{' '}{t("to keep this booking in your history.")}</p>}
    </form>
  );
}
