import { AnimatePresence, motion } from 'framer-motion';
import { t } from '../lib/i18n';
import { useState } from 'react';
import { Img, Lightbox, PageHeader, useSEO } from '../components/ui';
import { GALLERY, GALLERY_GROUPS } from '../lib/gallery';
import { IMG } from '../lib/images';

const RATIO = { tall: 'aspect-[3/4]', wide: 'aspect-[3/2]', square: 'aspect-square' };

export default function Gallery() {
  useSEO(t('Gallery'), t('Signature dishes, the dining room, atmosphere, the kitchen at work and special events at TASTE HEAVEN.'));
  const [group, setGroup] = useState<string>('All');
  const [index, setIndex] = useState<number | null>(null);
  const shots = GALLERY.filter((s) => group === 'All' || s.group === group);
  return (
    <>
      <PageHeader title={t("Gallery")} intro={t("Plates, rooms and the small moments between courses.")} image={IMG.roomTables} />
      <div className="wrap py-10">
        <div className="mb-10 flex flex-wrap gap-2" role="group" aria-label={t("Filter gallery")}>
          {['All', ...GALLERY_GROUPS].map((g) => <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)} className={`btn btn-sm ${group === g ? 'btn-gold' : 'btn-quiet'}`}>{t(g)}</button>)}
        </div>
        <div className="columns-2 gap-3 lg:columns-3 [&>*]:mb-3">
          <AnimatePresence mode="popLayout">
            {shots.map((s, i) => (
              <motion.button key={s.src} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIndex(i)} aria-label={t("View larger: {name}", { name: t(s.alt) })}
                className={`zoom group relative block w-full break-inside-avoid ${RATIO[s.shape]}`}>
                <Img src={s.src} alt={t(s.alt)} width={600} className="h-full w-full" />
                <span className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/85 to-transparent p-4 pt-10 text-start text-sm opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">{t(s.alt)}</span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      </div>
      <Lightbox shots={shots} index={index} onIndex={setIndex} />
    </>
  );
}
