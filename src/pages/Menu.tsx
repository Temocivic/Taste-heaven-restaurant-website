import { AnimatePresence, motion } from 'framer-motion';
import { getLang, loc, t } from '../lib/i18n';
import { Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DishRow } from '../components/Dish';
import { ErrorState, Field, PageHeader, Pagination, Spinner, useAsync, useSEO } from '../components/ui';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { IMG } from '../lib/images';
import { DIETARY, type MenuItem } from '../lib/types';

const PAGE_SIZE = 12;
const SORTS: Record<string, [string, (a: MenuItem, b: MenuItem) => number]> = {
  menu: [t("Menu order"), (a, b) => a.sort_order - b.sort_order],
  'price-asc': [t("Price, low to high"), (a, b) => a.price - b.price],
  'price-desc': [t("Price, high to low"), (a, b) => b.price - a.price],
  name: [t("Name"), (a, b) => loc(a, 'name').localeCompare(loc(b, 'name'), getLang())],
  chef: [t("Chef recommendations first"), (a, b) => Number(b.chef_recommended) - Number(a.chef_recommended) || a.sort_order - b.sort_order],
};

export default function MenuPage() {
  useSEO(t('Menu'), t('Starters, seafood, steak, pasta, desserts and more. Search and filter the TASTE HEAVEN menu.'));
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? 'all', q = params.get('q') ?? '', sort = params.get('sort') ?? 'menu', diet = params.get('diet') ?? '';
  const onlyAvailable = params.get('available') === '1';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const set = (key: string, value: string) => setParams((p) => { if (value) p.set(key, value); else p.delete(key); if (key !== 'page') p.delete('page'); return p; }, { replace: true, preventScrollReset: true });
  const data = useAsync(async () => { const [categories, menu, offers] = await Promise.all([api.categories(), api.menu(), api.offers()]); return { categories, menu, offers }; });

  const { categories = [], menu = [], offers = [] } = data.data ?? {};
  const needle = q.trim().toLowerCase();
  const shown = menu
    .filter((m) => category === 'all' || (category === 'signature' ? m.signature : categories.find((c) => c.id === m.category_id)?.slug === category))
    .filter((m) => !needle || [m.name, m.name_ar, m.description, m.description_ar, ...m.ingredients, ...(m.ingredients_ar ?? [])].join(' ').toLowerCase().includes(needle))
    .filter((m) => !diet || (m.dietary as string[]).includes(diet))
    .filter((m) => !onlyAvailable || m.available)
    .sort((SORTS[sort] ?? SORTS.menu)[1]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const visible = shown.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const tabs = [{ slug: 'all', name: t("All") }, { slug: 'signature', name: t("Signature Dishes") }, ...categories.map((c) => ({ slug: c.slug, name: loc(c, 'name') }))];
  const grouped = category === 'all' && sort === 'menu'
    ? categories.map((c) => ({ title: loc(c, 'name'), dishes: visible.filter((m) => m.category_id === c.id) })).filter((g) => g.dishes.length)
    : [{ title: tabs.find((tab) => tab.slug === category)?.name ?? t("Dishes"), dishes: visible }];

  return (
    <>
      <PageHeader title={t("The menu")} intro={t("Order à la carte, or ask for the chef to choose. Please tell us about any allergy when you book and again at the table.")} image={IMG.leafDish} />
      {offers.map((o) => <p key={o.id} className="border-y border-gold/40 bg-coal px-5 py-3 text-center text-sm"><strong className="font-normal text-gold-soft">{loc(o, 'title')}.</strong> {loc(o, 'description')}{' '}{t("Until")}{' '}{formatDate(o.valid_until)}.</p>)}

      <div className="sticky top-20 z-30 border-b border-line bg-ink">
        <div className="wrap flex gap-1 overflow-x-auto" role="group" aria-label={t("Menu categories")}>
          {tabs.map((tab) => (
            <button key={tab.slug} aria-pressed={category === tab.slug} onClick={() => set('category', tab.slug === 'all' ? '' : tab.slug)}
              className={`relative whitespace-nowrap px-3 py-4 transition-colors ${category === tab.slug ? 'text-gold' : 'muted hover:text-ivory'}`}>
              {tab.name}
              {category === tab.slug && <motion.span layoutId="menu-tab" className="absolute inset-x-3 bottom-0 h-px bg-gold" />}
            </button>
          ))}
        </div>
      </div>

      <div className="wrap py-10">
        <div className="grid gap-4 md:grid-cols-[1fr_14rem_14rem] md:items-end">
          <Field label={t("Search dishes or ingredients")}>
            <input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder={t("Try truffle or lobster")} />
          </Field>
          <Field label={t("Dietary need")}>
            <select value={diet} onChange={(e) => set('diet', e.target.value)}>
              <option value="">{t("Any")}</option>
              {DIETARY.map((d) => <option key={d} value={d}>{t(d)}</option>)}
            </select>
          </Field>
          <Field label={t("Sort by")}>
            <select value={sort} onChange={(e) => set('sort', e.target.value === 'menu' ? '' : e.target.value)}>
              {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </Field>
        </div>
        <div className="muted mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#c9b180]" checked={onlyAvailable} onChange={(e) => set('available', e.target.checked ? '1' : '')} />{t("Only what is available today")}</label>
          <span role="status">{data.loading ? '' : shown.length === 1 ? t("1 item") : t("{n} items", { n: shown.length })}</span>
        </div>

        {data.loading && <Spinner />}
        {data.error && <ErrorState message={data.error} retry={data.reload} />}
        {!data.loading && !data.error && shown.length === 0 && (
          <div className="py-20 text-center">
            <Search className="mx-auto mb-4 text-gold" aria-hidden />
            <p className="mb-5">{t("No dishes match those filters.")}</p>
            <button className="btn btn-line" onClick={() => setParams({}, { replace: true })}>{t("Clear filters")}</button>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div key={category + sort + diet + onlyAvailable + page} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {grouped.filter((g) => g.dishes.length).map((g) => (
              <section key={g.title} className="mt-14">
                <h2 className="h-section mb-4 text-center !text-4xl">{g.title}</h2>
                <div className="grid gap-x-14 lg:grid-cols-2">{g.dishes.map((d) => <DishRow key={d.id} dish={d} />)}</div>
              </section>
            ))}
          </motion.div>
        </AnimatePresence>
        <Pagination page={Math.min(page, pages)} pages={pages} onPage={(n) => { set('page', n > 1 ? String(n) : ''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      </div>
    </>
  );
}
