# Where each grading item lives

Use this file in your demo: every line says what to show and where the code is.

## Project grade

| Item (weight) | What to show | Where in the code |
|---|---|---|
| **MVC & Routing (15)** | The server is split into **Models** (MongoDB collections), **Views** (the JSON each page receives, plus the React front end that draws it), **Controllers** (the logic for each request) and **Routes** (the URL table). | Models `server/models/` · Controllers `server/controllers/` · Views `server/views/present.ts` and `src/` (React) · Routes `server/routes/` (API) and `src/App.tsx` (pages) · Shared logic `server/services/` · Middleware `server/middleware/` |
| **Authentication, security & privacy (5)** | Register, sign in, sign out, change and reset password. Passwords are hashed (bcrypt, 12 rounds), never returned by the API. Admin pages need the admin role on the server, not just in the browser. Also: login rate limiting, CSRF header, security headers (CSP, HSTS), NoSQL-injection protection, private profile photos. | `server/controllers/authController.ts` · `server/middleware/auth.ts` · `server/middleware/security.ts` · `server/app.ts` (helmet) · tests in `server/api.test.ts` |
| **Sessions (5)** | `express-session` with the session stored in MongoDB (`sessions` collection, via connect-mongo). HttpOnly cookie `th.sid`, new session id on every sign-in (stops session fixation), session destroyed on sign-out, other devices signed out on password change or role change. | `server/middleware/session.ts` · `server/controllers/authController.ts` |
| **Uploading files (5)** | Admin: dish photo upload (Menu → Add dish). Customer: profile photo (Profile → My details). `multipart/form-data` through **multer**, 5 MB limit, the real file type is checked from its bytes (a renamed `.exe` or an SVG is refused), stored in MongoDB, profile photos are private. | `server/middleware/upload.ts` · `server/controllers/adminController.ts` (`upload`) · `server/controllers/accountController.ts` (`uploadPhoto`) · `src/pages/Profile.tsx` · `src/pages/admin/common.tsx` |
| **Error handling (5)** | One central error handler returns safe JSON; the front end shows readable messages; a React error boundary and a 404 page exist; the server logs crashes and never leaks stack traces; failed database connection prints how to fix it. | `server/middleware/errors.ts` · `server/index.ts` · `src/App.tsx` (`Boundary`, `NotFound`) · `src/components/ui.tsx` (`ErrorState`) |
| **Data validation, front end + back end (10)** | The same rules run in the browser (instant messages next to each field) and again on the server with **zod** (never trusting the browser). Examples: email, phone, password strength, dates, party size, lengths, numbers, URLs. | Front end: `src/lib/validation.ts`, `useForm` in `src/components/ui.tsx`, `EntityForm` in `src/pages/admin/common.tsx` · Back end: `server/validators/schemas.ts`, `parse()` in `server/middleware/security.ts` |
| **CRUD operations (15)** | **Users** (admin: Users → Add user, edit, change role, delete; customers edit their profile and delete their account) · **Menu items / products** · **Categories** · **Tables** · **Offers** · **Reservations** (create, read, change, cancel) · **Reviews** · **Opening hours** · **Restaurant info**. Safety rules: you cannot delete yourself or change your own role; a category with dishes cannot be deleted. | `server/controllers/adminController.ts` · `server/controllers/reservationController.ts` · `src/pages/admin/` |
| **AJAX / Fetch (5)** | Every page talks to the API with `fetch` and updates without reloading: live availability of tables, weather note, search, filters, paging, admin edits, uploads. | `src/lib/api/index.ts` (the only place that calls `fetch`) |
| **UI/UX quality (5)** | Luxury black/gold identity, custom logo, animations that respect "reduce motion", keyboard focus, accessible dialogs, loading and error states, mobile menu, responsive tables that become cards on phones. | `src/index.css` · `src/components/` |
| **Innovation (10)** | **Design your evening** (`/plan`): choose appetite, budget, dietary need and drinks and the site builds a full menu from the live menu; "Suggest another" gives different menus; one click sends it to the reservation. Also: double-booking impossible even when 25 people book at once (database-level locks), weather advice for the terrace, calendar download (.ics), bilingual site with right-to-left layout. | `src/lib/plan.ts` (+ `plan.test.ts`) · `src/pages/Plan.tsx` · `server/services/booking.ts` |

## Bonus

| Item | What to show | Where |
|---|---|---|
| **HTTPS support (5)** | `npm run make-cert` creates a certificate; set the three lines in `.env` and the site runs on `https://localhost:4000` with HSTS, secure cookies and an HTTP→HTTPS redirect. On a real host the platform provides the certificate. | `server/index.ts` · `scripts/make-cert.ts` · `server/app.ts` · `.env.example` |
| **Localization (5)** | English and Arabic, with full right-to-left layout, Arabic fonts, Arabic dates/times/numbers, Arabic dish names stored in the database (editable in Admin), and booking e-mails sent in the guest's language. Language button in the header. A test fails if any text lacks a translation. | `src/lib/i18n.ts` · `src/lib/ar.ts` · `src/lib/i18n.test.ts` · `src/index.css` (RTL section) |
| **External API (5)** | **Open-Meteo** weather forecast for the chosen booking date, called by the server (cached 30 minutes, 5 second timeout), shown with terrace advice. Free for non-commercial use, no key. | `server/services/weather.ts` · `src/components/Booking.tsx` (`Weather`) |
| **Responsive UI** | Checked automatically at 360, 768, 1024, 1366 and 1920 px in English and Arabic: no sideways scrolling. | `src/index.css` and every page |
| **Pagination** | Admin tables are paged **by the database** (search, filters and page number all run in MongoDB, 10 rows per page). The public menu is paged 12 dishes per page and the page is kept in the address. | `usePaged` in `src/pages/admin/common.tsx` · `list()` in `server/controllers/adminController.ts` · `src/pages/Menu.tsx` |
| **Deployment & domain name** | Needs your own accounts, so it is done by you. Step by step in `DEPLOY.md`. The repository already contains `Dockerfile` and `render.yaml`. | `DEPLOY.md` |

## Automated proof

* `npm test`: unit tests (booking rules, evening planner, translations) and integration tests against a real MongoDB (double booking, sessions, uploads, paging, users and roles, privacy, injection, password reset, weather).
* A browser run clicks through the whole site as guest, customer and admin, in English and Arabic.
