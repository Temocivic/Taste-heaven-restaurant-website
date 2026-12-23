import { AnimatePresence, motion } from 'framer-motion';
import { getLang, isRtl, LANGS, setLang, t } from '../lib/i18n';
import { Globe, Menu, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth, useSite, useToast } from '../context';
import { api } from '../lib/api';
import { BRAND } from '../lib/config';
import { formatTime, WEEKDAYS } from '../lib/format';
import type { DayHours } from '../lib/types';
import { isEmail } from '../lib/validation';
import { Lockup, Wordmark } from './Logo';
import { Field, Img, SubmitButton, useDialog, useForm } from './ui';

const NAV = [['/', t("Home")], ['/menu', t("Menu")], ['/about', t("Our story")], ['/contact', t("Contact")]];

export function Navbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const ref = useDialog(open, () => setOpen(false));
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const account = user ? '/profile' : '/account';
  const linkClass = ({ isActive }: { isActive: boolean }) => `relative py-2 text-[.95rem] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left rtl:after:origin-right after:bg-gold after:transition-transform after:duration-500 hover:text-gold-soft hover:after:scale-x-100 ${isActive ? 'text-gold-soft after:scale-x-100' : 'after:scale-x-0'}`;

  return (
    <header className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-500 ${solid ? 'border-line bg-ink/95' : 'border-transparent bg-gradient-to-b from-ink/80 to-transparent'}`}>
      <div className="wrap flex h-20 items-center justify-between gap-6">
        <Link to="/" aria-label={t("{name}, home", { name: BRAND.name })}><Lockup /></Link>
        <nav aria-label={t("Main")} className="hidden items-center gap-7 xl:flex">
          {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={linkClass}>{label}</NavLink>)}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitch />
          {user?.isAdmin && <Link to="/admin" className="link hidden text-sm sm:block">{t("Admin")}</Link>}
          <Link to={account} aria-label={user ? t("Your profile") : t("Sign in")} className="p-2 hover:text-gold">{user?.profile.avatar_url ? <Img src={user.profile.avatar_url} alt="" width={60} className="h-7 w-7 rounded-full" /> : <User size={20} />}</Link>
          <Link to="/reservations" className="btn btn-gold btn-sm hidden sm:inline-flex">{t("Book a table")}</Link>
          <button className="p-2 xl:hidden" onClick={() => setOpen(true)} aria-label={t("Open menu")} aria-expanded={open}><Menu /></button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={t("Site menu")} className="fixed inset-0 flex h-dvh flex-col overflow-y-auto bg-ink xl:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.55, ease: [0.7, 0, 0.2, 1] }}>
            <div className="wrap flex h-20 shrink-0 items-center justify-between">
              <Link to="/" aria-label={t("Home")} onClick={() => setOpen(false)}><Lockup /></Link>
              <button className="p-2" onClick={() => setOpen(false)} aria-label={t("Close menu")}><X /></button>
            </div>
            <nav aria-label={t("Mobile")} className="wrap flex flex-col pb-10 pt-4">
              {[...NAV, ['/reservations/manage', t("My reservation")], [account, user ? t("Your profile") : t("Sign in")], ...(user?.isAdmin ? [['/admin', t("Admin")]] : [])].map(([to, label], i) => (
                <motion.div key={to} initial={{ opacity: 0, x: isRtl() ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.04 }}>
                  <NavLink to={to} end onClick={() => setOpen(false)} className={({ isActive }) => `block border-b border-line py-3 font-display text-2xl ${isActive ? 'text-gold' : ''}`}>{label}</NavLink>
                </motion.div>
              ))}
              <Link to="/reservations" onClick={() => setOpen(false)} className="btn btn-gold mt-8">{t("Book a table")}</Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/** Switches between English and Arabic. The page reloads so every string and the layout direction change together. */
export function LanguageSwitch() {
  const other = LANGS.find((l) => l.code !== getLang())!;
  return <button type="button" onClick={() => setLang(other.code)} lang={other.code} aria-label={t("Change language to {language}", { language: other.name })} className="flex items-center gap-1.5 p-2 text-sm hover:text-gold"><Globe size={18} aria-hidden /><span>{other.name}</span></button>;
}

/** Groups consecutive days that share the same hours, Monday first. */
export function hoursRows(hours: DayHours[]) {
  const rows: { from: number; to: number; text: string }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const h = hours.find((x) => x.weekday === d);
    const text = !h || h.closed ? t("Closed") : t("{open}, last seating {last}", { open: formatTime(h.open), last: formatTime(h.last_seating) });
    const last = rows[rows.length - 1];
    if (last && last.text === text) last.to = d; else rows.push({ from: d, to: d, text });
  }
  return rows.map((r) => ({ days: r.from === r.to ? t(WEEKDAYS[r.from]) : t("{from} to {to}", { from: t(WEEKDAYS[r.from]), to: t(WEEKDAYS[r.to]) }), text: r.text }));
}

export function HoursList() {
  const { hours } = useSite();
  return (
    <dl className="divide-y divide-line border-y border-line">
      {hoursRows(hours).map((r) => (
        <div key={r.days} className="flex flex-wrap justify-between gap-x-6 py-3"><dt>{r.days}</dt><dd className="muted">{r.text}</dd></div>
      ))}
    </dl>
  );
}

export function Newsletter() {
  const toast = useToast();
  const f = useForm({ email: '' }, (v) => (isEmail(v.email) ? {} : { email: t("Enter an email address like name@example.com.") }), async (v) => {
    await api.subscribe(v.email); f.reset();
    toast(t("You are on the list."));
  });
  return (
    <form onSubmit={f.onSubmit} noValidate className="flex w-full max-w-md flex-col gap-3 sm:flex-row sm:items-start">
      <Field label={t("Email for news and seasonal menus")} error={f.errors.email} className="flex-1"><input type="email" autoComplete="email" {...f.bind('email')} /></Field>
      <SubmitButton busy={f.busy} className="sm:mt-[1.85rem]">{t("Subscribe")}</SubmitButton>
    </form>
  );
}

const SOCIAL: Record<'instagram' | 'facebook' | 'x', [string, string]> = {
  instagram: [t("Instagram"), "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9Zm0 2a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM17.300 5.500a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400Z"],
  facebook: [t("Facebook"), 'M14 22v-8h3l.5-4H14V8c0-1.100.400-2 2-2h1.700V2.400C17.300 2.300 16.200 2 15 2c-3 0-5 1.800-5 5.200V10H7v4h3v8h4Z'],
  x: ['X', "M3 3h5l4.300 5.900L17.400 3h2.400l-6.400 7.300L21 21h-5l-4.700-6.400L5.700 21H3.300l6.800-7.800L3 3Zm3.500 1.600 10.400 14.800h1.700L8.200 4.600H6.500Z"],
};

export function Footer() {
  const { info } = useSite();
  return (
    <footer className="border-t border-line bg-coal">
      <div className="wrap py-16">
        <div className="flex flex-col justify-between gap-10 border-b border-line pb-12 lg:flex-row lg:items-end">
          <div><h2 className="h-card mb-2">{t("Stay at our table")}</h2><p className="muted max-w-sm">{t("New menus and seasonal offers, a few times a year.")}</p></div>
          <Newsletter />
        </div>
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Wordmark stacked className="mb-5 h-20 w-auto text-gold" />
            <p className="font-display text-lg italic text-stone">{t(BRAND.tagline)}</p>
          </div>
          <address className="not-italic">
            <h2 className="mb-3 text-xl">{t("Find us")}</h2>
            <p className="muted">{info.address}<br />{info.city}</p>
            <p className="mt-3"><a className="link" href={`tel:${info.phone.replace(/[^+\d]/g, '')}`}>{info.phone}</a><br /><a className="link break-all" href={`mailto:${info.email}`}>{info.email}</a></p>
          </address>
          <nav aria-label={t("Footer")}>
            <h2 className="mb-3 text-xl">{t("Visit")}</h2>
            <ul className="muted space-y-1">
              {[['/reservations', t("Book a table")], ['/reservations/manage', t("Manage a reservation")], ['/menu', t("Menu")], ['/account', t("Your account")]].map(([to, l]) => (
                <li key={to}><Link to={to} className="hover:text-gold-soft">{l}</Link></li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="mb-3 text-xl">{t("Follow")}</h2>
            <ul className="flex gap-3">
              {(Object.keys(SOCIAL) as (keyof typeof SOCIAL)[]).filter((k) => /^https:\/\//.test(info[k])).map((k) => (
                <li key={k}><a href={info[k]} target="_blank" rel="noreferrer" aria-label={t("{name} (opens in a new tab)", { name: t(SOCIAL[k][0]) })} className="grid h-11 w-11 place-items-center border border-line transition-colors hover:border-gold hover:bg-gold hover:text-ink">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden><path fillRule="evenodd" d={SOCIAL[k][1]} /></svg>
                </a></li>
              ))}
            </ul>
          </div>
        </div>
        <p className="muted border-t border-line pt-6 text-sm">© {new Date().getFullYear()} {BRAND.name}{t(". All rights reserved.")}</p>
      </div>
    </footer>
  );
}
