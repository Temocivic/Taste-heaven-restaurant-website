import { Star } from 'lucide-react';
import { t } from '../lib/i18n';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Details, isUpcoming, ReservationActions } from '../components/ReservationCard';
import { ErrorState, Field, Img, Spinner, Status, SubmitButton, useAsync, useForm, useSEO } from '../components/ui';
import { useAuth, useToast } from '../context';
import { api } from '../lib/api';
import { formatDate, formatTime } from '../lib/format';
import { isPhone, isStrongPassword } from '../lib/validation';
import { PasswordRules } from './Account';

const TABS = ['Upcoming', 'History', 'My details', 'Password', 'Leave a review', 'Delete account'] as const;

export default function Profile() {
  useSEO(t('Your profile'), t('Your reservations and details.'), true);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Upcoming');
  const data = useAsync(() => api.myReservations(), [user?.id]);
  const upcoming = (data.data ?? []).filter(isUpcoming).reverse();
  const past = (data.data ?? []).filter((r) => !isUpcoming(r));

  return (
    <div className="wrap max-w-4xl pb-24 pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="h-section">{user!.profile.full_name || t("Your profile")}</h1><p className="muted mt-2 break-all">{user!.email}</p></div>
        <button className="btn btn-quiet btn-sm" onClick={async () => { navigate('/'); await api.signOut(); }}>{t("Sign out")}</button>
      </div>
      <div className="mt-8 flex gap-6 overflow-x-auto border-b border-line" role="group" aria-label={t("Profile sections")}>
        {TABS.map((name) => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)} className={`-mb-px whitespace-nowrap border-b py-3 ${tab === name ? 'border-gold text-gold' : 'muted border-transparent'}`}>{t(name)}</button>)}
      </div>
      <div className="mt-10">
        {(tab === 'Upcoming' || tab === 'History') && data.loading && !data.data && <Spinner />}
        {data.error && <ErrorState message={data.error} retry={data.reload} />}
        {tab === 'Upcoming' && data.data && (upcoming.length ? (
          <div className="space-y-12">{upcoming.map((r) => <article key={r.id}><h2 className="h-card mb-4">{formatDate(r.date)}</h2><Details r={r} /><div className="mt-5"><ReservationActions key={r.status + r.date + r.time} r={r} onChanged={() => data.reload()} /></div></article>)}</div>
        ) : <div><p className="mb-5">{t("You have no upcoming reservations.")}</p><Link to="/reservations" className="btn btn-gold">{t("Book a table")}</Link></div>)}
        {tab === 'History' && data.data && (past.length ? (
          <table className="admin-table"><thead><tr><th>{t("Date")}</th><th>{t("Time")}</th><th>{t("Guests")}</th><th>{t("Reference")}</th><th>{t("Status")}</th></tr></thead>
            <tbody>{past.map((r) => <tr key={r.id}><td data-label={t("Date")}>{formatDate(r.date, 'short')}</td><td data-label={t("Time")}>{formatTime(r.time)}</td><td data-label={t("Guests")}>{r.party_size}</td><td data-label={t("Reference")}>{r.code}</td><td data-label={t("Status")}><Status value={r.status} /></td></tr>)}</tbody></table>
        ) : <p>{t("Past visits and cancellations will appear here.")}</p>)}
        {tab === 'My details' && <DetailsForm />}
        {tab === 'Password' && <PasswordForm />}
        {tab === 'Leave a review' && <ReviewForm />}
        {tab === 'Delete account' && <DeleteAccount />}
      </div>
    </div>
  );
}

function DetailsForm() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const p = user!.profile;
  const f = useForm({ full_name: p.full_name, phone: p.phone, dietary_notes: p.dietary_notes, marketing: p.marketing },
    (v) => ({ ...(v.full_name.trim().length >= 2 ? {} : { full_name: t("Enter your full name.") }), ...(!v.phone.trim() || isPhone(v.phone) ? {} : { phone: t("Enter a phone number with at least 7 digits.") }) }),
    async (v) => { await api.updateProfile(v); await refresh(); toast(t("Details saved.")); });
  return (
    <div className="max-w-lg">
    <PhotoUpload />
    <form onSubmit={f.onSubmit} noValidate className="mt-8 grid gap-5">
      <Field label={t("Full name")} error={f.errors.full_name}><input maxLength={120} {...f.bind('full_name')} /></Field>
      <Field label={t("Phone")} error={f.errors.phone}><input type="tel" maxLength={30} {...f.bind('phone')} /></Field>
      <Field label={t("Dietary notes and allergies")} hint={t("Added to your next booking’s requests.")}><textarea maxLength={1000} {...f.bind('dietary_notes')} /></Field>
      <label className="flex items-center gap-3"><input type="checkbox" className="h-4 w-4 accent-[#c9b180]" checked={f.values.marketing} onChange={(e) => f.set('marketing', e.target.checked)} />{t("Send me news and seasonal menus")}</label>
      <SubmitButton busy={f.busy} className="justify-self-start">{t("Save details")}</SubmitButton>
    </form>
    </div>
  );
}

/** Uploads a profile photo with multipart/form-data and shows it without reloading the page. */
function PhotoUpload() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [selectedName, setSelectedName] = useState('');
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) { toast(t("Choose an image smaller than 5 MB."), true); return; }
    setSelectedName(file.name);
    setBusy(true);
    try { await api.uploadPhoto(file); await refresh(); toast(t("Photo updated.")); } catch (err) { toast((err as Error).message, true); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-5">
      {user!.profile.avatar_url ? <Img src={user!.profile.avatar_url} alt={t("Your profile photo")} width={200} className="h-20 w-20 shrink-0 rounded-full" /> : <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-line font-display text-2xl text-gold" aria-hidden>{(user!.profile.full_name || user!.email)[0].toUpperCase()}</span>}
      <div className="min-w-0 flex-1">
        <p className="label mb-2">{t("Profile photo (JPG, PNG or WebP, up to 5 MB)")}</p>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <label className={`btn btn-line btn-sm relative overflow-hidden ${busy ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}>
            {busy ? t("Uploading photo...") : t("Choose picture")}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={(e) => void onFile(e)} aria-label={t("Choose picture")} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
          <span className="min-w-0 max-w-full truncate text-sm text-stone" aria-live="polite">{selectedName || t("No picture chosen")}</span>
        </div>
      </div>
    </div>
  );
}

function DeleteAccount() {
  const { refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const f = useForm({ password: '' }, (v) => (v.password ? {} : { password: t("Enter your current password.") }),
    async (v) => { if (!window.confirm(t("Delete your account for good? This cannot be undone."))) return; await api.deleteAccount(v.password); navigate('/'); await refresh(); toast(t("Your account has been deleted.")); });
  return (
    <form onSubmit={f.onSubmit} noValidate className="grid max-w-lg gap-5">
      <p>{t("Deleting your account removes your profile, photo and sign-in. Past reservations stay in the restaurant’s records without your account attached.")}</p>
      <Field label={t("Current password")} error={f.errors.password}><input type="password" autoComplete="current-password" {...f.bind('password')} /></Field>
      <SubmitButton busy={f.busy} className="justify-self-start !border-rose !text-rose">{t("Delete my account")}</SubmitButton>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const f = useForm({ current: '', next: '', confirm: '' },
    (v) => ({ ...(v.current ? {} : { current: t("Enter your current password.") }), ...(isStrongPassword(v.next) ? {} : { next: t("Meet all the requirements below.") }), ...(v.next === v.confirm ? {} : { confirm: t("The passwords do not match.") }) }),
    async (v) => { await api.changePassword(v.current, v.next); f.reset(); toast(t("Password changed.")); });
  return (
    <form onSubmit={f.onSubmit} noValidate className="grid max-w-lg gap-5">
      <Field label={t("Current password")} error={f.errors.current}><input type="password" autoComplete="current-password" {...f.bind('current')} /></Field>
      <Field label={t("New password")} error={f.errors.next}><input type="password" autoComplete="new-password" {...f.bind('next')} /></Field>
      <PasswordRules value={f.values.next} />
      <Field label={t("Repeat new password")} error={f.errors.confirm}><input type="password" autoComplete="new-password" {...f.bind('confirm')} /></Field>
      <SubmitButton busy={f.busy} className="justify-self-start">{t("Change password")}</SubmitButton>
    </form>
  );
}

function ReviewForm() {
  const [sent, setSent] = useState(false);
  const f = useForm({ rating: 5, body: '' }, (v) => (v.body.trim().length >= 10 && v.body.length <= 600 ? {} : { body: t("Write between 10 and 600 characters.") }),
    async (v) => { await api.submitReview(v.rating, v.body.trim()); setSent(true); });
  if (sent) return <p role="status">{t("Thank you. Your review will appear once our team has read it.")}</p>;
  return (
    <form onSubmit={f.onSubmit} noValidate className="grid max-w-lg gap-5">
      <fieldset><legend className="label mb-2">{t("Your rating")}</legend>
        <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-label={t("{n} stars", { n })} aria-pressed={f.values.rating === n} onClick={() => f.set('rating', n)} className="p-1 text-gold"><Star size={26} fill={n <= f.values.rating ? 'currentColor' : 'none'} /></button>)}</div>
      </fieldset>
      <Field label={t("Your review")} error={f.errors.body}><textarea maxLength={600} {...f.bind('body')} /></Field>
      <SubmitButton busy={f.busy} className="justify-self-start">{t("Submit review")}</SubmitButton>
    </form>
  );
}
