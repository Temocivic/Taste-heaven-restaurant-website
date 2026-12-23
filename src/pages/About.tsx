import { Link } from 'react-router-dom';
import { t } from '../lib/i18n';
import { Counter, Img, PageHeader, Reveal, useAsync, useSEO } from '../components/ui';
import { useSite } from '../context';
import { api } from '../lib/api';
import { IMG } from '../lib/images';

const VALUES = [
  [t("The season decides"), t("The menu moves when the ingredients do. When something is past its best, it leaves the page.")],
  [t("Fire, handled gently"), t("Charcoal gives depth. Restraint keeps the ingredient recognisable.")],
  [t("Hospitality without theatre"), t("We remember how you like your water and never interrupt a good sentence.")],
];

export default function About() {
  useSEO(t('About us'), t('The story, values and dining room of TASTE HEAVEN.'));
  const { hours, info } = useSite();
  const menu = useAsync(() => api.menu());
  const stats: [number, string][] = [[menu.data?.length ?? 0, t("dishes on the current menu")], [5, t("courses in the tasting menu")], [hours.filter((h) => !h.closed).length, t("evenings a week")], [info.max_party, t("guests per booking")]];
  return (
    <>
      <PageHeader title={t("About TASTE HEAVEN")} intro={t("A restaurant built around one belief: a great meal is something you experience, not something you finish.")} image={IMG.roomLamps} />
      <section className="section wrap grid gap-12 lg:grid-cols-2 lg:items-center">
        <Reveal>
          <h2 className="h-section">{t("Our story")}</h2>
          <p className="lede mt-6">{t("We wanted a room where the evening belongs to the guest. Tables stand far enough apart for private conversation. The kitchen is close enough that you can catch the scent of the grill.")}</p>
          <p className="muted mt-4 max-w-xl">{t("The name is a promise we try to keep course by course: that each bite should be worth pausing for. That means short menus, careful sourcing and a team that stays long enough to know our regulars.")}</p>
        </Reveal>
        <div className="zoom aspect-[4/5]"><Img src={IMG.roomTree} alt={t("The dining room with a tree at its centre")} className="h-full w-full" /></div>
      </section>
      <section className="border-y border-line bg-coal">
        <div className="wrap grid grid-cols-2 gap-8 py-14 lg:grid-cols-4">
          {stats.map(([n, label]) => <div key={label}><p className="price text-6xl"><Counter to={n} /></p><p className="muted mt-2 max-w-48">{label}</p></div>)}
        </div>
      </section>
      <section className="section wrap">
        <h2 className="h-section mb-10">{t("What we hold to")}</h2>
        <div className="border-t border-line">
          {VALUES.map(([t, d]) => <div key={t} className="grid gap-2 border-b border-line py-8 md:grid-cols-2"><h3 className="h-card">{t}</h3><p className="muted max-w-xl">{d}</p></div>)}
        </div>
      </section>
      <section className="wrap pb-24 text-center">
        <div className="zoom mb-10 aspect-[4/3] sm:aspect-[21/9]"><Img src={IMG.longTable} alt={t("A long table set with candles")} width={1400} className="h-full w-full" /></div>
        <Link to="/reservations" className="btn btn-gold me-3">{t("Book a table")}</Link>
        <Link to="/chef" className="btn btn-quiet mt-3">{t("Meet the kitchen")}</Link>
      </section>
    </>
  );
}
