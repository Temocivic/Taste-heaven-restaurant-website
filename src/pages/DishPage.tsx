import { ChevronLeft } from 'lucide-react';
import { getLang, loc, locList, t } from '../lib/i18n';
import { Link, useParams } from 'react-router-dom';
import { DishTile, Recommended } from '../components/Dish';
import { ErrorState, Img, Spinner, useAsync, useSEO } from '../components/ui';
import { api } from '../lib/api';
import { formatPrice } from '../lib/format';

export default function DishPage() {
  const { slug } = useParams();
  const data = useAsync(async () => { const [categories, menu] = await Promise.all([api.categories(), api.menu()]); return { categories, menu }; });
  const dish = data.data?.menu.find((m) => m.slug === slug);
  useSEO(dish ? loc(dish, 'name') : t('Dish'), dish ? loc(dish, 'description') : t('A dish from the TASTE HEAVEN menu.'), !!data.data && !dish);

  if (data.loading) return <div className="min-h-svh pt-32"><Spinner /></div>;
  if (data.error) return <div className="min-h-svh pt-32"><ErrorState message={data.error} retry={data.reload} /></div>;
  if (!dish) return (
    <div className="wrap min-h-[70svh] pt-40 text-center">
      <h1 className="h-section">{t("This dish is no longer on the menu")}</h1>
      <Link to="/menu" className="btn btn-gold mt-8">{t("See the current menu")}</Link>
    </div>
  );
  const category = data.data!.categories.find((c) => c.id === dish.category_id);
  const related = data.data!.menu.filter((m) => m.category_id === dish.category_id && m.id !== dish.id).slice(0, 3);

  return (
    <article className="pt-20">
      <div className="grid lg:grid-cols-2">
        <div className="zoom h-[60svh] lg:sticky lg:top-20 lg:h-[calc(100svh-5rem)]"><Img key={dish.id} src={dish.image_url} alt={loc(dish, 'name')} width={1100} priority className="h-full w-full" /></div>
        <div className="px-6 py-12 sm:px-14 lg:px-20 lg:py-20">
          <Link to={`/menu?category=${category?.slug ?? ''}`} className="muted inline-flex items-center gap-1 text-sm hover:text-gold"><ChevronLeft size={16} className="flip" aria-hidden />{category ? loc(category, 'name') : t("Menu")}</Link>
          <h1 className="h-section mt-6">{loc(dish, 'name')}</h1>
          <p className="price mt-4 text-3xl">{formatPrice(dish.price)}</p>
          <p className={`mt-4 ${dish.available ? 'text-sage' : 'text-rose'}`}>{dish.available ? t("Available today") : t("Not available today")}</p>
          {(dish.chef_recommended || dish.signature) && <div className="mt-3 flex flex-wrap gap-5">{dish.chef_recommended && <Recommended />}{dish.signature && <span className="text-sm text-gold">{t("Signature dish")}</span>}</div>}
          <p className="lede mt-8">{loc(dish, 'description')}</p>
          <h2 className="mt-12 text-2xl">{t("Ingredients")}</h2>
          <ul className="mt-3 border-t border-line">{locList(dish, 'ingredients').map((i) => <li key={i} className="border-b border-line py-2.5">{i}</li>)}</ul>
          <h2 className="mt-10 text-2xl">{t("Dietary information")}</h2>
          <p className="mt-2 capitalize">{dish.dietary.length ? dish.dietary.map((d) => t(d)).join(getLang() === 'ar' ? '، ' : ', ') : t("No dietary labels")}</p>
          <p className="muted mt-2 text-sm">{t("Our kitchen handles nuts, gluten, dairy, shellfish and other allergens. Tell us about allergies before you order.")}</p>
          <Link to="/reservations" className="btn btn-gold mt-10">{t("Book a table")}</Link>
        </div>
      </div>
      {related.length > 0 && (
        <section className="section wrap">
          <h2 className="h-section mb-10">{t("Also in")}{' '}{category ? loc(category, 'name') : ''}</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{related.map((d) => <DishTile key={d.id} dish={d} />)}</div>
        </section>
      )}
    </article>
  );
}
