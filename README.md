# TASTE HEAVEN

*Where Every Bite Becomes an Experience.*

Restaurant website with reservations, customer accounts and an admin dashboard.

- **Front end:** React, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router, Lucide
- **Back end:** Node.js, Express, Mongoose, **MongoDB**, Nodemailer

## 1. Connect to MongoDB

You need [Node.js](https://nodejs.org) 22.12 or newer. Choose one of these.

### Option A: MongoDB Atlas (hosted, free tier, recommended)

Atlas may word its buttons slightly differently.

1. Sign up at https://cloud.mongodb.com.
2. Create a cluster: choose **Free (M0)**, pick the region closest to your guests, create it.
3. Create a database user with a username and password. Save the password.
4. Under network access, **add your current IP address**. Later, also add your web server's outbound IP.
   (`0.0.0.0/0` allows any address; use it only if your host has no fixed IP, and then use a long random password.)
5. On the cluster, click **Connect → Drivers** and copy the string that starts with `mongodb+srv://`.
6. Put your password into it and add the database name `tasteheaven` before the `?`:

   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/tasteheaven?retryWrites=true&w=majority
   ```

   If the password contains characters such as `@ : / ? #`, encode them (`@` becomes `%40`), or use letters and numbers only.

### Option B: MongoDB on your own computer or server

Install MongoDB Community Server, start it, and use `mongodb://127.0.0.1:27017/tasteheaven`.

## 2. Set up and run

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Open `.env` and set `MONGODB_URI` to your connection string. Then:

```bash
npm run seed                # menu, tables, opening hours (run once)
npm run create-admin        # asks for your admin email and password
npm run dev                 # website on http://localhost:5173, API on port 4000
```

You should see `Connected to MongoDB.` in the terminal. Sign in with your admin account to open the dashboard.

| Problem | Fix |
|---|---|
| `bad auth` / authentication failed | Wrong database user or password (this is not your Atlas login), or an unencoded character in the password |
| Times out / could not reach servers | Your IP address is not in the network access list |
| `The database is empty` | Run `npm run seed` |

## 3. Turn on email

Without `SMTP_URL` the site works but sends nothing. With it, guests get booking, change and cancellation emails
and password reset links, and you receive enquiries and contact messages.

```
SMTP_URL=smtps://USERNAME:PASSWORD@smtp.yourprovider.com:465
MAIL_FROM="TASTE HEAVEN <reservations@yourdomain.com>"
```

Use any SMTP provider. Encode `@` in the username as `%40`.

## 4. Put it online

One Node server delivers both the website and the API. Use a Node host (Render, Railway, Fly.io or a VPS),
not a static-only host.

- Build command: `npm ci --include=dev && npm run build`
- Start command: `npm start`
- Environment variables: everything in `.env.example`, with `APP_URL` and `VITE_SITE_URL` set to your `https://` address.
  Set `TRUST_PROXY=1` behind a single proxy such as Render or Nginx.
  Set `SESSION_SECRET` to a long random string (the server refuses to start in production without it). Full steps, including the domain name: `DEPLOY.md`.
- Run `npm run seed` and `npm run create-admin` once against the production database (you can do this from your computer
  by pointing `.env` at it).
- `VITE_` variables are read at build time, so rebuild after changing them.
- Run **one server instance**. The three-bookings-per-email limit and rate limits are tracked in that process.
  Double-booking protection lives in the database and holds with any number of instances.

## What is in the database

`users` (customers and admins, told apart by `role`), `sessions`, `menu_categories`, `menu_items`, `restaurant_tables`,
`reservations`, `opening_hours`, `restaurant_info`, `offers`, `reviews`, `event_inquiries`, `contact_messages`,
`newsletter_subscribers`, `images`. Schemas and indexes are in `server/db.ts` and are created on start.

**Double booking:** each active reservation stores one entry per table per five minutes it occupies, under a unique index.
MongoDB itself rejects a second booking for the same table and time.

**Security:** bcrypt password hashes, hashed session tokens in HttpOnly cookies, role checks on every admin request,
validated input, cross-site request protection, rate limits and security headers.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Website and API with reload |
| `npm run build` | Type check and build the website |
| `npm start` | Production server |
| `npm run seed` | Load starting data (does nothing if data exists) |
| `npm run create-admin` | Create or promote an admin; also resets that admin's password |
| `npm test` | Booking rule tests. Set `MONGODB_TEST_URI` (name must contain `test`; it is wiped) to include API tests |

## Before launch

- Replace placeholder details (Admin → Restaurant info), menu and prices (Admin → Menu items), and team text (`src/pages/Chef.tsx`).
- Replace the Unsplash stock photos (`src/lib/images.ts`) with your own. Upload dish photos in the dashboard.
- Add a privacy notice and terms: you store names, emails, phones and dietary notes.
- Turn on database backups (check what your Atlas tier includes).
- Public forms are rate limited but have no CAPTCHA. New accounts are not email-verified.
- Add a `sitemap.xml` for your domain. Payments are not implemented.

## Project structure

```
server/        API: db.ts (MongoDB models), auth.ts, public.ts, admin.ts, booking.ts, mail.ts, schemas.ts
scripts/       seed.ts, create-admin.ts
src/           website: components/, pages/, context/, lib/ (booking rules are shared with the server)
```


## Grading sheet

See `RUBRIC.md` (where each graded item is in the code and what to show) and `DEPLOY.md` (domain name and hosting).

## Languages

The site is available in English and Arabic (button in the header). Arabic text for dishes, categories and offers is stored in the database and can be edited in Admin. All other Arabic text is in `src/lib/ar.ts`.
