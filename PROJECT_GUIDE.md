# TASTE HEAVEN – team split and project guide

## 1. Team split (lines counted with `wc -l`, node_modules/dist/lockfile excluded)

| Person | Area | Lines |
|---|---|---|
| **Person 1** | Backend, database, security, tests, deployment, shared logic | **1,947** |
| **Person 2** | Front-end shell, design system, localization (English/Arabic), home/about/chef/gallery | **1,933** |
| **Person 3** | Booking flow, menu, accounts, admin dashboard, innovation (Plan), docs | **1,885** |

Rubric coverage per person (each can be evaluated individually):

| Rubric item | Person 1 | Person 2 | Person 3 |
|---|---|---|---|
| MVC and routing | models, controllers, routes, views | React Router in App.tsx | pages as views |
| Authentication | authController, auth middleware, bcrypt | | Account.tsx forms |
| Sessions | session.ts (MongoDB store) | | |
| Uploading files | upload.ts, Image model | | admin image field, Profile photo |
| Error handling | errors.ts, HttpError | ErrorState/Boundary in ui.tsx | form error messages |
| Validation (back + front) | schemas.ts (zod), validation.ts | useForm/Field in ui.tsx | EntityForm, page forms |
| CRUD | adminController | | admin pages |
| AJAX/Fetch | lib/api | | pages that call api |
| UI/UX, responsive | | index.css, Layout, ui.tsx | pages |
| Innovation | | | Plan.tsx + plan.ts |
| Bonus: HTTPS | make-cert.ts, security headers | | |
| Bonus: Localization | | i18n.ts, ar.ts | |
| Bonus: External API | weather.ts | | Booking.tsx shows forecast |
| Bonus: Pagination | server paging | Pagination in ui.tsx | Menu.tsx, usePaged |
| Bonus: Deployment | Dockerfile, render.yaml, DEPLOY.md | | |

### Person 1 – 1,947 lines
`package.json 63 · tsconfig.json 27 · vite.config.ts 18 · Dockerfile 9 · render.yaml 22 · DEPLOY.md 34`
`scripts/` create-admin 30, make-cert 13, seed 23
`server/` api.test 226, app 38, index 31; config/db 8, env 26; controllers/ account 32, admin 143, auth 78, reservation 38, site 59; middleware/ auth 16, errors 22, security 24, session 30, upload 22; models/ Content 19, Menu 16, Reservation 19, User 11, base 14, index 4; routes/ admin 12, auth 13, index 16, site 33; services/ booking 118, mail 28, users 9, weather 32; validators/schemas 53; views/present 12
`src/lib/` api/index 73, api/types 65, booking 39, booking.test 37, config 8, format 35, seed 82, seed.ar 36, types 48, validation 18
`src/context/index.tsx 65`

### Person 2 – 1,933 lines
`index.html 21 · src/main.tsx 11 · src/App.tsx 95 · src/index.css 98`
`src/components/` Layout 161, Logo 65, ui 249
`src/lib/` ar 713, i18n 54, i18n.test 32, images 71, gallery 26
`src/pages/` About 48, Chef 40, Gallery 37, Home 212

### Person 3 – 1,885 lines
`README.md 134 · RUBRIC.md 34`
`src/components/` Booking 99, Dish 43, ReservationCard 70
`src/lib/` plan 40, plan.test 26
`src/pages/` Account 113, Confirmation 51, Contact 64, DishPage 53, Manage 42, Menu 107, Plan 103, PrivateDining 98, Profile 138, Reservations 85
`src/pages/admin/` Overview 75, common 167, content 169, index 35, people 139

Note: `ar.ts` (713 lines) is a plain dictionary; if you want to weight by difficulty, Person 2's real load is lighter and Person 1's heavier. Swap `src/lib/seed.ts` + `seed.ar.ts` (118) to Person 2 if you want to even that out.

## 2. Architecture in one picture

```
Browser (React 19 + TS)  --fetch /api/...-->  Express 5  -->  Mongoose models  -->  MongoDB
 pages = View                                  routes -> controllers (C)             (data, sessions,
 src/lib/api = AJAX client                     zod validators, services              uploaded images)
```

* **Model**: `server/models/*` (Mongoose schemas).
* **View**: React pages, plus `server/views/present.ts` which shapes JSON.
* **Controller**: `server/controllers/*`, mounted by `server/routes/*`.
* Request pipeline (`server/routes/index.ts`): `cookieParser → express.json(100kb) → sameSiteOnly (CSRF header) → sessions() → identify → /auth | /admin | site routes → notFound`, then `errors.ts` turns any `HttpError` into `{error}` JSON.

## 3. Validation – two layers, one set of rules

The same functions are used on both sides: `server/validators/schemas.ts` imports `isEmail`, `isPhone`, `isStrongPassword` from `src/lib/validation.ts`, so a rule cannot drift apart.

```ts
// src/lib/validation.ts (shared)
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v) => /^\+?[0-9 ()\-.]{7,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7;
// server/validators/schemas.ts
export const register = z.object({ email, password, full_name: str(120, 2), phone: optionalPhone.default('') });
// server/middleware/security.ts
export function parse(schema, value) {            // 400 "Check <field>: <message>"
  const r = schema.safeParse(value);
  if (!r.success) throw new HttpError(400, `Check ${r.error.issues[0].path.join('.')}: ${r.error.issues[0].message}`);
  return r.data;
}
```

* **Frontend**: `useForm(initial, validate, submit)` in `ui.tsx` runs the page's validator, shows messages under each `Field`; admin forms use `EntityForm` in `admin/common.tsx` (required, whole/decimal number ranges, email, phone, password strength, https/`/api/images/` URLs, max lengths, smallest party ≤ seats).
* **Backend**: zod schemas for every write; update routes use `.partial()` and only touch keys that were actually sent.

## 4. Key flows with code

**Sessions (Person 1)** – `session.ts`: cookie `th.sid` (HttpOnly, SameSite=lax, Secure on https), stored in MongoDB `sessions`; `req.session.regenerate()` on sign-in prevents fixation; `endSessionsOf(userId)` signs a user out everywhere after a password or role change.

**Double-booking prevention (Person 1)** – each reservation stores `locks: ["tableId|date|minute", …]` in 5-minute slices under a **unique** index. Two people who book the same table at the same instant: MongoDB rejects the second with E11000 and `book()` tries the next-best table, else answers "no longer available".
```ts
for (const table of freeTables(s, date, time, party, seating)) {
  try { return await Reservation.create({ ..., locks: locksFor(table.id, date, time, dining_minutes) }); }
  catch (e) { if (!isDuplicate(e, 'locks')) throw e; }   // someone else took it: next table
}
```
A per-email queue (`oneAtATime`) plus the max-3-upcoming rule stops one person flooding the book.

**Uploads (Person 1)** – `upload.ts`: multer memory storage, 5 MB, then the file's **magic bytes** decide the type (name/MIME sent by the browser are ignored); bytes are saved in MongoDB `images`, served from `/api/images/:id`. Profile photos have an `owner` so only that user can read them.

**External API (Person 1)** – `weather.ts` calls Open-Meteo, caches 30 minutes, 5 s timeout, and never breaks booking: on failure it returns `{available:false}`. The booking page shows "terrace weather" advice.

**Localization (Person 2)** – every string is `t("English text")`; `ar.ts` maps it to Arabic; DB content uses `name`/`name_ar` through `loc()`. Language is stored in `localStorage` (`th.lang`), `applyLang()` sets `lang` and `dir="rtl"`; CSS uses logical properties. `i18n.test.ts` fails if any key lacks Arabic or placeholders differ.

**Admin CRUD + pagination (Person 3)** – one generic backend resource table in `adminController.ts` (create/update/remove/list per collection) and one generic UI (`DataTable`, `usePaged`, `Editor`). Server returns `{rows,total}` for `?page&limit&q&filters`.

**Innovation (Person 3)** – "Design your evening": `plan.ts` picks courses by appetite, budget, diet and drinks from the live menu, then pre-fills the reservation note.

## 5. What each person should be able to explain
* **Person 1**: pipeline order above, why zod + shared rules, session lifecycle, unique-index locking, upload magic bytes, bcrypt 12 rounds, helmet/CSP/HSTS, rate limits, how tests start MongoDB.
* **Person 2**: how `t()` and RTL work, `useForm`/`Field`/`Modal`/`Pagination` in `ui.tsx`, routing and lazy pages in `App.tsx`, the design tokens in `index.css`.
* **Person 3**: the booking steps (date → slots → details → confirmation → manage by code), account/profile/review flows, `EntityForm` validation, admin pages, the Plan algorithm.

## 6. Audit result (2026-12-23)
Fixed: admin forms lacked email/phone/password/length/whole-number/image-URL checks; server accepted private-dining dates in the past (client already blocked them); a table's smallest party could exceed its seats. Added 4 Arabic strings and an API test. Checks: typecheck clean, build OK, 28/28 tests pass.
