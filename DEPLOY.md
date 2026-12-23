# Putting the site on the internet (deployment and domain name)

This part needs your own accounts (and a small payment for the domain), so I cannot do it for you. The project is ready for it. Everything below can be done for free except the domain name (about 10 to 15 USD a year).

## 1. Database: MongoDB Atlas (free)
1. Create an account at mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access** → add a user with a password.
3. **Network Access** → allow `0.0.0.0/0` (needed because hosting providers change addresses).
4. **Connect → Drivers** → copy the connection string and put the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/tasteheaven?retryWrites=true&w=majority`
5. Load the menu once from your computer: put that string in `.env` as `MONGODB_URI` and run `npm run seed`, then `npm run create-admin`.

## 2. Hosting: Render (free web service)
1. Put the project on GitHub (private repository is fine). `.env` and `certs/` are already ignored.
2. On render.com choose **New → Blueprint** and select the repository. It reads `render.yaml`.
3. Fill in the values it asks for: `MONGODB_URI` (from step 1), `APP_URL` (the address Render gives you, e.g. `https://taste-heaven.onrender.com`) and `VITE_SITE_URL` (the same address). `SESSION_SECRET` is generated for you.
4. Deploy. Render builds with `npm ci --include=dev && npm run build` and starts `npm start`. **HTTPS is automatic.**
5. Free services sleep after inactivity; the first visit after a break takes about a minute. A paid plan removes this.

(Any host that runs Node 22 works the same way: Railway, Fly.io, a VPS. The `Dockerfile` is included for hosts that prefer containers.)

## 3. Domain name
1. Buy a domain at a registrar (Namecheap, Cloudflare, GoDaddy...). Students can often get a free one with the GitHub Student Developer Pack.
2. In Render: your service → **Settings → Custom Domains → Add**, type your domain (for example `tasteheaven.xyz` and `www.tasteheaven.xyz`).
3. Render shows the DNS records to add. In the registrar's DNS page add exactly those (usually an `A`/`ALIAS` record for the root and a `CNAME` for `www` pointing to `taste-heaven.onrender.com`).
4. Wait from a few minutes up to a few hours. Render then issues the HTTPS certificate by itself.
5. Change `APP_URL` and `VITE_SITE_URL` in Render to `https://your-domain` and redeploy (e-mail links and cookies use them).

## 4. Optional but recommended
* **Email**: set `SMTP_URL` (for example a Gmail app password) so booking confirmations and password resets are really sent.
* **Restaurant details**: sign in as admin → Restaurant info → set the real address, phone, latitude and longitude (the weather uses them).

## 5. Check after deploying
Open the site over `https://`, register, make a booking, sign in as admin, upload a dish photo, switch to Arabic.
