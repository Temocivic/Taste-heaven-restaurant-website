import { t } from '../lib/i18n';
import { Img, PageHeader, Reveal, useSEO } from '../components/ui';
import { IMG } from '../lib/images';

/* Add your team's names and portraits here before launch. */
const TEAM = [
  { role: t("Executive chef"), image: IMG.chefTweezers, text: t("Writes the menu, sets the pace of the kitchen and tastes every sauce before service. Cooks by season first and technique second.") },
  { role: t("Head of the grill"), image: IMG.grillTongs, text: t("Looks after the charcoal and the dry-ageing room. Knows each cut by weight, age and the time it needs to rest.") },
  { role: t("Pastry chef"), image: IMG.chefPlates, text: t("Laminates in the morning and plates at night, with desserts that are less sweet than you expect.") },
];

export default function Chef() {
  useSEO(t('Chef and culinary team'), t('The kitchen, grill and pastry teams behind TASTE HEAVEN.'));
  return (
    <>
      <PageHeader title={t("Chef and culinary team")} intro={t("Quiet kitchen, sharp knives, one standard for every plate that leaves the pass.")} image={IMG.chefLamb} />
      <section className="section wrap max-w-4xl text-center">
        <blockquote className="font-display text-[clamp(1.6rem,3.4vw,2.6rem)] italic leading-snug">{t("“Cook the ingredient until it tastes most like itself, and then stop.”")}</blockquote>
        <p className="muted mt-5">{t("The rule on the kitchen wall")}</p>
      </section>
      <div className="wrap space-y-20 pb-24">
        {TEAM.map((m, i) => (
          <Reveal key={m.role} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
            <div className={`zoom aspect-[4/3] ${i % 2 ? 'md:order-2' : ''}`}><Img src={m.image} alt={t("{role} at work", { role: m.role })} className="h-full w-full" /></div>
            <div><h2 className="h-section">{m.role}</h2><p className="lede mt-5">{m.text}</p></div>
          </Reveal>
        ))}
      </div>
    </>
  );
}
