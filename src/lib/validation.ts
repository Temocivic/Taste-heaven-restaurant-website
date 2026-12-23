import { t } from './i18n';
export type Errors = Record<string, string>;
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v: string) => /^\+?[0-9 ()\-.]{7,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7;
export const isValidName = (v: string) => {
  const name = v.trim();
  return name.length >= 2 && name.length <= 120 && /^[\p{L}\p{M}]+(?:[ .'-][\p{L}\p{M}]+)*$/u.test(name);
};
export const PASSWORD_RULES: [string, (p: string) => boolean][] = [
  [t('At least 8 characters'), (p) => p.length >= 8],
  [t('An uppercase and a lowercase letter'), (p) => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  [t('A number'), (p) => /\d/.test(p)],
];
export const isStrongPassword = (p: string) => PASSWORD_RULES.every(([, test]) => test(p));

export function contactErrors(v: { name: string; email: string; phone?: string }, phoneRequired = true): Errors {
  const e: Errors = {};
  if (!isValidName(v.name)) e.name = t('Enter your full name.');
  if (!isEmail(v.email)) e.email = t('Enter an email address like name@example.com.');
  if (v.phone !== undefined && (phoneRequired || v.phone.trim()) && !isPhone(v.phone)) e.phone = t('Enter a phone number with at least 7 digits.');
  return e;
}
