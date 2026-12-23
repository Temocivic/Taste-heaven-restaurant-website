import { RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState, Field, Img, PageHeader, Spinner, useAsync, useSEO } from '../components/ui';
import { api } from '../lib/api';
import { formatPrice } from '../lib/format';
import { IMG } from '../lib/images';
import { loc, t } from '../lib/i18n';
import { buildPlan, type Appetite, type Drinks } from '../lib/plan';
import { DIETARY, type Dietary } from '../lib/types';

export const PLAN_KEY = 'th.plan';

export default function Plan() {
  useSEO(t('Design your evening'), t('Tell us your appetite, budget and dietary needs and we will suggest a full menu from tonight’s dishes.'));
  const navigate = useNavigate();
  const menu = useAsync(() => api.menu());
  const [appetite, setAppetite] = useState<Appetite>('full');
  const [drinks, setDrinks] = useState<Drinks>('none');
  const [diet, setDiet] = useState<Dietary | ''>('');
  const [budget, setBudget] = useState(5000);
  const [guests, setGuests] = useState(2);
  const [variant, setVariant] = useState(0);
  const plan = useMemo(() => (menu.data ? buildPlan(menu.data, { appetite, budget, diet, drinks }, variant) : null), [menu.data, appetite, budget, diet, drinks, variant]);
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setVariant(0); };

  const book = () => {
    if (!plan) return;
    const text = `${t("Menu planned on the website for {n} guests:", { n: guests })} ${plan.courses.map((c) => `${t(c.course)}: ${loc(c.dish, 'name')}`).join('; ')}.`;
    try { sessionStorage.setItem(PLAN_KEY, text); } catch { /* optional */ }
    navigate('/reservations');
  };

  return (
    <>
      <PageHeader title={t("Design your evening")} intro={t("Choose how hungry you are and what you would like to spend. We build the menu from the dishes available today.")} image={IMG.roomTables} />
      <div className="wrap grid gap-12 py-14 lg:grid-cols-[20rem_1fr]">
        <form className="space-y-6" onSubmit={(e) => e.preventDefault()} aria-label={t("Your preferences")}>
          <Field label={t("Appetite")}>
            <select value={appetite} onChange={(e) => change(setAppetite)(e.target.value as Appetite)}>
              <option value="light">{t("Light: three courses")}</option><option value="full">{t("Full: four courses")}</option><option value="tasting">{t("Tasting: five courses")}</option>
            </select>
          </Field>
          <Field label={t("Budget per guest")} hint={formatPrice(budget)}>
            <input type="range" min={1500} max={10000} step={100} value={budget} onChange={(e) => change(setBudget)(Number(e.target.value))} className="accent-[#c9b180]" />
          </Field>
          <Field label={t("Dietary need")}>
            <select value={diet} onChange={(e) => change(setDiet)(e.target.value as Dietary | '')}>
              <option value="">{t("Any")}</option>{DIETARY.map((d) => <option key={d} value={d}>{t(d)}</option>)}
            </select>
          </Field>
          <Field label={t("Drinks")}>
            <select value={drinks} onChange={(e) => change(setDrinks)(e.target.value as Drinks)}>
              <option value="none">{t("No drinks")}</option><option value="alcohol-free">{t("Alcohol-free")}</option>
            </select>
          </Field>
          <Field label={t("Guests")}>
            <select value={guests} onChange={(e) => setGuests(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </Field>
        </form>

        <section aria-live="polite">
          {menu.loading && <Spinner />}
          {menu.error && <ErrorState message={menu.error} retry={menu.reload} />}
          {plan && (
            <>
              {plan.missing.length > 0 && <p className="mb-6 border border-line p-4 text-sm">{t("Nothing on today’s menu fits that need for: {courses}.", { courses: plan.missing.map((m) => t(m)).join(', ') })}</p>}
              {plan.courses.length === 0 ? <p>{t("No dishes match those choices. Try a different dietary need.")}</p> : (
                <>
                  <ol className="divide-y divide-line border-y border-line">
                    {plan.courses.map(({ course, dish }) => (
                      <li key={course} className="flex items-center gap-5 py-5">
                        <Img src={dish.image_url} alt="" width={160} className="h-20 w-20 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="muted text-sm">{t(course)}</p>
                          <Link to={`/menu/${dish.slug}`} className="font-display text-xl hover:text-gold-soft sm:text-2xl">{loc(dish, 'name')}</Link>
                        </div>
                        <span className="price text-lg">{formatPrice(dish.price)}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
                    <div>
                      <p className="muted text-sm">{t("Per guest")}</p>
                      <p className="price text-3xl">{formatPrice(plan.perPerson)}</p>
                      <p className="muted mt-1 text-sm">{t("For {n} guests: {total}", { n: guests, total: formatPrice(plan.perPerson * guests) })}</p>
                      {plan.overBudget && <p role="alert" className="error-text mt-2">{t("This is the closest menu, but it is above your budget.")}</p>}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" className="btn btn-line" onClick={() => setVariant((v) => v + 1)}><RefreshCw size={16} aria-hidden />{t("Suggest another")}</button>
                      <button type="button" className="btn btn-gold" onClick={book}>{t("Book a table for this evening")}</button>
                    </div>
                  </div>
                  <p className="muted mt-6 text-sm">{t("Prices are per person and exclude service. Nothing is charged online: your choices are added to your reservation request as a note for the kitchen.")}</p>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
