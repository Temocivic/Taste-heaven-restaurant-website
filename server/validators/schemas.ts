import { z } from 'zod';
import { DIETARY } from '../../src/lib/types';
import { addDays, restaurantNow } from '../../src/lib/format';
import { isEmail, isPhone, isStrongPassword, isValidName } from '../../src/lib/validation';

const str = (max: number, min = 0) => z.string().trim().min(min).max(max);
export const email = z.string().trim().toLowerCase().max(200).refine(isEmail, 'enter a valid email address');
export const phone = z.string().trim().max(30).refine(isPhone, 'enter a valid phone number');
const optionalPhone = z.union([z.literal(''), phone]);
const fullName = str(120, 2).refine(isValidName, 'enter a valid full name');
export const password = z.string().max(72, 'use at most 72 characters').refine(isStrongPassword, 'choose a stronger password');
export const date = z.iso.date();
export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5][05]$/, 'use a time in 5-minute steps');
const seating = z.enum(['any', 'main', 'window', 'terrace', 'private']);
const party = z.number().int().min(1).max(100);

export const lang = z.enum(['en', 'ar']).default('en');
export const register = z.object({ email, password, full_name: fullName, phone: optionalPhone.default('') });
export const login = z.object({ email, password: z.string().max(200) });
export const profilePatch = z.object({ full_name: fullName, phone: optionalPhone, dietary_notes: str(1000), marketing: z.boolean() }).partial();
export const booking = z.object({ date, time, party_size: party, seating, name: fullName, email, phone, occasion: str(60).default(''), requests: str(1000).default(''), lang });
export const own = z.object({ code: str(12, 8).transform((s) => s.toUpperCase()), email });
export const change = own.extend({ date, time, party_size: party, seating, requests: str(1000).default('') });
export const inquiry = z.object({ name: fullName, email, phone, event_type: str(80, 2), date: date.refine((d) => d >= addDays(restaurantNow().date, 1), 'choose a date from tomorrow onwards'), guests: z.number().int().min(1).max(500), budget: str(60).default(''), message: str(2000).default('') });
export const message = z.object({ name: fullName, email, subject: str(160, 2), message: str(2000, 10) });
export const review = z.object({ rating: z.number().int().min(1).max(5), body: str(600, 10) });

/* Admin */
const image = z.string().max(600).refine((s) => s === '' || /^https:\/\//.test(s) || /^\/api\/images\/[\w-]+$/.test(s), 'use an https address or upload a photo');
const link = z.union([z.literal(''), z.string().max(300).startsWith('https://')]);
const five = z.number().int().multipleOf(5);
export const menuItem = z.object({
  name: str(120, 2), name_ar: str(120).default(''), description: str(2000), description_ar: str(2000).default(''), ingredients_ar: z.array(str(120, 1)).max(50).default([]), price: z.number().min(460).max(2600), category_id: str(80, 1), ingredients: z.array(str(120, 1)).max(50),
  dietary: z.array(z.enum(DIETARY as [string, ...string[]])), chef_recommended: z.boolean(), signature: z.boolean(), chef_special: z.boolean(),
  available: z.boolean(), image_url: image, sort_order: z.number().int(),
});
export const category = z.object({ name: str(60, 2), name_ar: str(60).default(''), sort_order: z.number().int() });
const tableShape = z.object({ label: str(30, 1), seats: party, min_party: party, area: z.enum(['main', 'window', 'terrace', 'private']), active: z.boolean() });
export const table = tableShape.refine((x) => x.min_party <= x.seats, { message: 'smallest party cannot exceed the seats', path: ['min_party'] });
export const tablePatch = tableShape.partial();
export const offer = z.object({ title: str(120, 2), title_ar: str(120).default(''), description: str(1000), description_ar: str(1000).default(''), valid_until: date, active: z.boolean() });
export const hours = z.object({ closed: z.boolean(), open: time, last_seating: time }).refine((h) => h.closed || h.last_seating >= h.open, 'last seating must be after opening');
export const info = z.object({
  address: str(200, 2), city: str(120, 1), phone, email, instagram: link, facebook: link, x: link,
  dining_minutes: five.min(30).max(360), slot_minutes: five.min(15).max(120), auto_confirm_max_party: z.number().int().min(0).max(100),
  max_party: party, booking_window_days: z.number().int().min(1).max(365), avg_spend: z.number().min(0).max(100000), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180),
});
export const reservationPatch = z.object({ status: z.enum(['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'rejected', 'no_show']), bill_total: z.number().min(0).max(1_000_000).nullable() }).partial();
const role = z.enum(['customer', 'admin']);
export const userCreate = z.object({ email, password, full_name: fullName, phone: optionalPhone.default(''), role, dietary_notes: str(1000).default('') });
// An empty password field means "leave it unchanged".
export const userPatch = z.object({ full_name: fullName, phone: optionalPhone, dietary_notes: str(1000), role, password: z.union([z.literal('').transform(() => undefined), password]) }).partial();
export const reviewPatch = z.object({ status: z.enum(['pending', 'approved', 'hidden']) });
export const inboxPatch = z.object({ status: z.enum(['new', 'contacted', 'closed']) });
