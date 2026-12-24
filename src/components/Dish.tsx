import { Link } from 'react-router-dom';
import { getLang, loc, t } from '../lib/i18n';
import { ChefHat } from 'lucide-react';
import { formatPrice } from '../lib/format';
import type { MenuItem } from '../lib/types';
import { Img } from './ui';

export const Recommended = () => <span className="inline-flex items-center gap-1.5 text-sm text-gold"><ChefHat size={15} aria-hidden />{t("Chef recommends")}</span>;

export function DishTile({ dish, tall }: { dish: MenuItem; tall?: boolean }) {
  return (
    <Link to={`/menu/${dish.slug}`} className="group block">
      <div className={`zoom ${tall ? 'aspect-[3/4]' : 'aspect-[4/3]'}`}><Img src={dish.image_url} alt={loc(dish, 'name')} width={700} className="h-full w-full" /></div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="h-card transition-colors group-hover:text-gold-soft">{loc(dish, 'name')}</h3>
        <span className="price text-lg">{formatPrice(dish.price)}</span>
      </div>
      <p className="muted mt-1 line-clamp-2 max-w-md">{loc(dish, 'description')}</p>
    </Link>
  );
}

/** A printed-menu line with a photograph. */
export function DishRow({ dish }: { dish: MenuItem }) {
  return (
    <Link to={`/menu/${dish.slug}`} className={`group flex gap-5 border-b border-line py-6 ${dish.available ? '' : 'opacity-60'}`}>
      <div className="zoom h-24 w-24 shrink-0 sm:h-32 sm:w-32"><Img src={dish.image_url} alt="" width={260} className="h-full w-full" /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h3 className="text-xl transition-colors group-hover:text-gold-soft sm:text-2xl">{loc(dish, 'name')}</h3>
          <span aria-hidden className="hidden min-w-4 flex-1 border-b border-dotted border-line sm:block" />
          <span className="price ms-auto text-lg">{formatPrice(dish.price)}</span>
        </div>
        <p className="muted mt-1 line-clamp-2 text-[.95rem]">{loc(dish, 'description')}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {dish.chef_recommended && <Recommended />}
          {!dish.available && <span className="text-rose">{t("Not available today")}</span>}
          {dish.category_id !== 'beverages' && dish.dietary.length > 0 && <span className="muted capitalize">{dish.dietary.map((d) => t(d)).join(getLang() === 'ar' ? '، ' : ', ')}</span>}
        </div>
      </div>
    </Link>
  );
}
