import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { getLang, loc, locList, t } from '../lib/i18n';
import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DishTile } from '../components/Dish';
import { HoursList } from '../components/Layout';
import { Mark, Wordmark } from '../components/Logo';
import { ErrorState, Img, Lightbox, Reveal, Spinner, useAsync, useSEO } from '../components/ui';
import { useSite } from '../context';
import { api } from '../lib/api';
import { BRAND, SITE_URL } from '../lib/config';
import { formatDate, formatPrice, formatTime, restaurantNow, weekdayOf, WEEKDAYS } from '../lib/format';
import { GALLERY } from '../lib/gallery';
import { IMG } from '../lib/images';

const EVENING = [
  ['6:00', t("Arrival"), t("A welcome and three small bites while you settle in.")],
  ['6:30', t("The first courses"), t("Garden and sea, served cool and bright.")],
  ['7:15', t("From the fire"), t("The charcoal course, carved and finished at the table.")],
  ['8:00', t("At the table"), t("A quiet pause between courses, with time to enjoy each dish.")],
  ['8:45', t("Sweet close"), t("Dessert, coffee and no hurry to leave.")],
];

function useRestaurantSchema() {
  const { info, hours } = useSite();
  useEffect(() => {
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'Restaurant', name: BRAND.name, slogan: BRAND.tagline, servesCuisine: 'Contemporary fine dining', priceRange: '$$$$',
      url: SITE_URL || location.origin, telephone: info.phone, email: info.email, acceptsReservations: true, hasMenu: `${SITE_URL || location.origin}/menu`,
      address: { '@type': 'PostalAddress', streetAddress: info.address, addressLocality: info.city },
      openingHoursSpecification: hours.filter((h) => !h.closed).map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: WEEKDAYS[h.weekday], opens: h.open, closes: '23:59' })),
    });
    document.head.appendChild(el);
    return () => el.remove();
  }, [info, hours]);
}

export default function Home() {
  useSEO('', t('TASTE HEAVEN is a fine dining restaurant where every bite becomes an experience. Explore the menu and reserve your table.'));
  useRestaurantSchema();
  const { info, hours } = useSite();
  const { scrollY } = useScroll();
  const reduce = useReducedMotion();
  const drift = useTransform(scrollY, [0, 900], [0, reduce ? 0 : 160]);
  const data = useAsync(async () => {
    const [menu, reviews, offers] = await Promise.all([api.menu(), api.reviews(), api.offers()]);
    return { menu, reviews, offers };
  });
  const [shot, setShot] = useState<number | null>(null);
  const today = restaurantNow().date;
  const todayHours = hours.find((h) => h.weekday === weekdayOf(today));
  const signatures = data.data?.menu.filter((m) => m.signature).slice(0, 4) ?? [];
  const special = data.data?.menu.find((m) => m.chef_special && m.available);
  const rooms = GALLERY.filter((g) => g.group === 'Interior');

  return (
    <>
      <section className="relative flex min-h-svh items-center justify-center overflow-hidden text-center" aria-label={t("Welcome")}>
        <motion.div style={{ y: drift }} className="absolute inset-0">
          <motion.div className="h-full w-full" initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 2.6, ease: [0.2, 0.6, 0.2, 1] }}>
            <Img src={IMG.heroTable} alt="" width={1800} priority className="h-full w-full" />
          </motion.div>
        </motion.div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,11,10,.55),rgba(12,11,10,.82)_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink to-transparent" />
        <div className="wrap relative flex flex-col items-center pb-16 pt-28">
          <Mark className="mb-8 h-16 w-16 text-gold" />
          <Wordmark animate className="hidden w-full max-w-5xl text-ivory sm:block" />
          <Wordmark animate stacked className="w-[82%] max-w-sm text-ivory sm:hidden" />
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.9 }} className="flex flex-col items-center">
            <h1 className="mt-8 max-w-3xl text-[clamp(1.5rem,3vw,2.4rem)] italic text-gold-soft">{t(BRAND.tagline)}</h1>
            <p className="mt-4 max-w-xl text-ivory/80">{t("A dining room for long evenings: the season on the plate, live fire in the kitchen and service that notices everything.")}</p>
            <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:flex-row">
              <Link to="/reservations" className="btn btn-gold">{t("Book a table")}</Link>
              <Link to="/menu" className="btn btn-line">{t("Discover our menu")}</Link>
            </div>
            {todayHours && <p className="muted mt-7 text-sm">{todayHours.closed ? t("Closed today.") : t("Open today from {time}.", { time: formatTime(todayHours.open) })}</p>}
          </motion.div>
        </div>
      </section>

      <section className="section wrap grid items-center gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <h2 className="h-section">{t("A table set for the whole evening")}</h2>
          <p className="lede mt-6">{t("We seat each table once at a time and let dinner take as long as it takes. The kitchen cooks what the week gives us: day-boat fish, aged beef, vegetables picked that morning.")}</p>
          <Link to="/about" className="link mt-6 inline-block">{t("Read about the house")}</Link>
        </Reveal>
        <div className="grid grid-cols-5 gap-4 lg:col-span-7">
          <div className="zoom col-span-3 aspect-[3/4]"><Img src={IMG.formalTable} alt={t("A table set for dinner")} width={650} className="h-full w-full" /></div>
          <div className="zoom col-span-2 mt-16 aspect-[2/3]"><Img src={IMG.chefGarnish} alt={t("A chef garnishing a small dish")} width={450} className="h-full w-full" /></div>
        </div>
      </section>

      <section className="section border-y border-line bg-coal">
        <div className="wrap">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <h2 className="h-section">{t("Signature dishes")}</h2>
            <Link to="/menu?category=signature" className="link">{t("See all signatures")}</Link>
          </div>
          {data.loading && <Spinner />}
          {data.error && <ErrorState message={data.error} retry={data.reload} />}
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {signatures.map((d, i) => <Reveal key={d.id} delay={i * 0.08} className={i % 2 ? 'lg:mt-14' : ''}><DishTile dish={d} tall /></Reveal>)}
          </div>
        </div>
      </section>

      {special && (
        <section className="grid lg:grid-cols-2">
          <div className="zoom min-h-[22rem] lg:min-h-[40rem]"><Img src={special.image_url} alt={loc(special, 'name')} width={1100} className="h-full w-full" /></div>
          <Reveal className="flex flex-col justify-center px-6 py-16 sm:px-14 lg:px-20">
            <h2 className="h-section">{t("The chef’s special")}</h2>
            <p className="mt-8 font-display text-3xl text-gold-soft">{loc(special, 'name')}</p>
            <p className="lede mt-3">{loc(special, 'description')}</p>
            <p className="muted mt-4">{t("With")}{' '}{locList(special, 'ingredients').join(getLang() === 'ar' ? '، ' : ', ').toLowerCase()}.</p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <span className="price text-3xl">{formatPrice(special.price)}</span>
              <Link to={`/menu/${special.slug}`} className="btn btn-line">{t("View the dish")}</Link>
            </div>
          </Reveal>
        </section>
      )}

      <section className="relative">
        <Img src={IMG.chefScallops} alt="" width={1600} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-ink/80" />
        <Reveal className="section wrap relative max-w-3xl text-center">
          <h2 className="h-section">{t("It began with one long table")}</h2>
          <p className="mx-auto mt-6 max-w-2xl text-ivory/85">{t("TASTE HEAVEN started from a simple idea: that the meals people remember are the ones where nobody was rushed. Everything here, from the spacing of the tables to the order of the courses, follows from that.")}</p>
          <Link to="/about" className="btn btn-line mt-9">{t("Our story")}</Link>
        </Reveal>
      </section>

      <section className="section wrap border-b border-line text-center">
        <h2 className="h-section mx-auto max-w-2xl">{t("Design your evening")}</h2>
        <p className="lede mx-auto mt-4">{t("Tell us how hungry you are and what you would like to spend. We suggest a full menu from today’s dishes.")}</p>
        <Link to="/plan" className="btn btn-line mt-8">{t("Plan your evening")}</Link>
      </section>

      <section className="section wrap">
        <h2 className="h-section max-w-2xl">{t("How an evening unfolds")}</h2>
        <p className="lede mt-5">{t("The tasting experience, course by course. Times shift with your booking.")}</p>
        <ol className="mt-12 border-t border-line">
          {EVENING.map(([time, title, text]) => (
            <li key={time} className="group grid gap-x-8 gap-y-1 border-b border-line py-6 transition-colors hover:bg-coal md:grid-cols-[7rem_18rem_1fr] md:items-baseline md:px-4">
              <time className="price text-2xl">{time}</time><h3 className="h-card">{title}</h3><p className="muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {!!data.data?.reviews.length && (
        <section className="section border-y border-line bg-coal" aria-labelledby="reviews-h">
          <div className="wrap">
            <h2 id="reviews-h" className="h-section mb-12">{t("From our guests")}</h2>
            <div className="grid gap-10 md:grid-cols-3">
              {data.data.reviews.slice(0, 3).map((r) => (
                <figure key={r.id} className="flex flex-col">
                  <div className="mb-4 flex gap-1 text-gold" aria-label={t("{n} out of 5 stars", { n: r.rating })}>{Array.from({ length: r.rating }, (_, i) => <Star key={i} size={15} fill="currentColor" aria-hidden />)}</div>
                  <blockquote className="font-display text-2xl italic leading-snug">“{r.body}”</blockquote>
                  <figcaption className="muted mt-5">{r.author}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {data.data?.offers.map((o) => (
        <section key={o.id} className="wrap pt-20">
          <div className="flex flex-col justify-between gap-6 border border-gold/50 p-8 md:flex-row md:items-center">
            <div><h2 className="h-card text-gold-soft">{loc(o, 'title')}</h2><p className="muted mt-2 max-w-xl">{loc(o, 'description')}{' '}{t("Until")}{' '}{formatDate(o.valid_until)}.</p></div>
            <Link to="/reservations" className="btn btn-gold shrink-0">{t("Reserve for this")}</Link>
          </div>
        </section>
      ))}

      <section className="section wrap" aria-labelledby="room-h">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 id="room-h" className="h-section">{t("Inside the room")}</h2>
          <Link to="/gallery" className="link">{t("Open the gallery")}</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
          {rooms.map((r, i) => (
            <button key={r.src} onClick={() => setShot(i)} aria-label={t("View larger: {name}", { name: t(r.alt) })} className={`zoom ${i === 0 ? 'col-span-2 row-span-2' : i === 3 ? 'col-span-2' : ''} aspect-square md:aspect-auto md:min-h-52`}>
              <Img src={r.src} alt={t(r.alt)} width={i === 0 ? 900 : 500} className="h-full w-full" />
            </button>
          ))}
        </div>
        <Lightbox shots={rooms} index={shot} onIndex={setShot} />
      </section>

      <section className="border-t border-line">
        <div className="section wrap grid gap-14 lg:grid-cols-2">
          <div><h2 className="h-section mb-8">{t("Opening hours")}</h2><HoursList /></div>
          <div className="flex flex-col justify-center">
            <h2 className="h-section mb-6">{t("Find us")}</h2>
            <address className="lede not-italic">{info.address}, {info.city}</address>
            <p className="mt-3"><a className="link" href={`tel:${info.phone.replace(/[^+\d]/g, '')}`}>{info.phone}</a></p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/reservations" className="btn btn-gold">{t("Book a table")}</Link>
              <Link to="/contact" className="btn btn-quiet">{t("Directions and contact")}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
