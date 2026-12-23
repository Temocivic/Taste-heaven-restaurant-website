import { Check, Circle } from 'lucide-react';
import { t } from '../lib/i18n';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Field, Img, SubmitButton, useForm, useSEO } from '../components/ui';
import { useAuth, useToast } from '../context';
import { api } from '../lib/api';
import { IMG } from '../lib/images';
import { contactErrors, isEmail, isStrongPassword, PASSWORD_RULES } from '../lib/validation';

export const PasswordRules = ({ value }: { value: string }) => (
  <ul className="space-y-1 text-sm" aria-label={t("Password requirements")}>
    {PASSWORD_RULES.map(([label, test]) => { const ok = test(value); return <li key={label} className={`flex items-center gap-2 ${ok ? 'text-sage' : 'text-stone'}`}>{ok ? <Check size={14} aria-label={t("met")} /> : <Circle size={10} className="mx-0.5" aria-label={t("not met")} />}{label}</li>; })}
  </ul>
);

export default function Account() {
  useSEO(t('Sign in or register'), t('Your TASTE HEAVEN account: reservations and preferences.'), true);
  const { user, loading } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  if (!loading && user) return <Navigate to={from ?? (user.isAdmin ? '/admin' : '/profile')} replace />;
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden lg:block"><Img src={IMG.formalTable} alt="" width={1000} priority className="absolute inset-0 h-full w-full" /><div className="absolute inset-0 bg-ink/40" /></div>
      <div className="flex items-center justify-center px-6 pb-20 pt-32">
        <div className="w-full max-w-md">
          <h1 className="h-section !text-4xl">{mode === 'in' ? t("Welcome back") : mode === 'up' ? t("Create your account") : t("Reset your password")}</h1>
          <div className="mt-6 flex gap-6 border-b border-line" role="group" aria-label={t("Sign in or register")}>
            {([['in', t("Sign in")], ['up', t("Register")]] as const).map(([m, l]) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`-mb-px border-b py-3 ${mode === m ? 'border-gold text-gold' : 'muted border-transparent'}`}>{l}</button>)}
          </div>
          <div className="mt-8">{mode === 'in' ? <SignIn onForgot={() => setMode('forgot')} /> : mode === 'up' ? <Register /> : <Forgot />}</div>
        </div>
      </div>
    </div>
  );
}

function SignIn({ onForgot }: { onForgot: () => void }) {
  const f = useForm({ email: '', password: '' },
    (v) => ({ ...(isEmail(v.email) ? {} : { email: t("Enter your email address.") }), ...(v.password ? {} : { password: t("Enter your password.") }) }),
    async (v) => { await api.signIn(v.email, v.password); });
  return (
    <>
      <form onSubmit={f.onSubmit} noValidate className="grid gap-5">
        <Field label={t("Email")} error={f.errors.email}><input type="email" autoComplete="username" {...f.bind('email')} /></Field>
        <Field label={t("Password")} error={f.errors.password}><input type="password" autoComplete="current-password" {...f.bind('password')} /></Field>
        <SubmitButton busy={f.busy}>{t("Sign in")}</SubmitButton>
        <button type="button" className="link justify-self-start text-sm" onClick={onForgot}>{t("Forgot your password?")}</button>
      </form>
    </>
  );
}

function Register() {
  const toast = useToast();
  const f = useForm({ full_name: '', email: '', phone: '', password: '', confirm: '' },
    (v) => {
      const e = contactErrors({ name: v.full_name, email: v.email, phone: v.phone }, false);
      if (e.name) { e.full_name = e.name; delete e.name; }
      if (!isStrongPassword(v.password)) e.password = t("Meet all the requirements below.");
      if (v.confirm !== v.password) e.confirm = t("The passwords do not match.");
      return e;
    },
    async ({ confirm: _, ...v }) => {
      await api.signUp(v);
      toast(t("Your account is ready."));
    });
  return (
    <form onSubmit={f.onSubmit} noValidate className="grid gap-5">
      <Field label={t("Full name")} error={f.errors.full_name}><input autoComplete="name" maxLength={120} {...f.bind('full_name')} /></Field>
      <Field label={t("Email")} error={f.errors.email}><input type="email" autoComplete="email" {...f.bind('email')} /></Field>
      <Field label={t("Phone (optional)")} error={f.errors.phone}><input type="tel" autoComplete="tel" maxLength={30} {...f.bind('phone')} /></Field>
      <Field label={t("Password")} error={f.errors.password}><input type="password" autoComplete="new-password" {...f.bind('password')} /></Field>
      <PasswordRules value={f.values.password} />
      <Field label={t("Repeat password")} error={f.errors.confirm}><input type="password" autoComplete="new-password" {...f.bind('confirm')} /></Field>
      <SubmitButton busy={f.busy}>{t("Create account")}</SubmitButton>
    </form>
  );
}

function Forgot() {
  const [sent, setSent] = useState(false);
  const f = useForm({ email: '' }, (v) => (isEmail(v.email) ? {} : { email: t("Enter your email address.") }), async (v) => { await api.requestPasswordReset(v.email); setSent(true); });
  if (sent) return <p role="status">{t("If an account exists for that address, a reset link is on its way.")}</p>;
  return (
    <form onSubmit={f.onSubmit} noValidate className="grid gap-5">
      <Field label={t("Email")} error={f.errors.email}><input type="email" autoComplete="email" {...f.bind('email')} /></Field>
      <SubmitButton busy={f.busy}>{t("Send reset link")}</SubmitButton>
    </form>
  );
}

export function ResetPassword() {
  useSEO(t('Choose a new password'), t('Set a new password.'), true);
  const token = useSearchParams()[0].get('token');
  const navigate = useNavigate();
  const toast = useToast();
  const f = useForm({ password: '' }, (v) => (isStrongPassword(v.password) ? {} : { password: t("Meet all the requirements below.") }),
    async (v) => { await api.resetPassword(token!, v.password); toast(t("Password updated.")); navigate('/profile'); });
  return (
    <div className="wrap min-h-[80svh] max-w-md pt-32">
      <h1 className="h-section !text-4xl">{t("Choose a new password")}</h1>
      {!token ? <p className="mt-6">{t("This link is incomplete.")}{' '}<Link to="/account" className="link">{t("Request a new one")}</Link>.</p> : (
        <form onSubmit={f.onSubmit} noValidate className="mt-8 grid gap-5">
          <Field label={t("New password")} error={f.errors.password}><input type="password" autoComplete="new-password" {...f.bind('password')} /></Field>
          <PasswordRules value={f.values.password} />
          <SubmitButton busy={f.busy}>{t("Save password")}</SubmitButton>
        </form>
      )}
    </div>
  );
}
