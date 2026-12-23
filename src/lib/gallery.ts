import { IMG } from './images';

export const GALLERY_GROUPS = ['Signature dishes', 'Interior', 'Atmosphere', 'Chef preparation', 'Special events'] as const;
export type GalleryGroup = (typeof GALLERY_GROUPS)[number];
/* shape drives the masonry rhythm */
const g = (group: GalleryGroup, src: string, alt: string, shape: 'tall' | 'wide' | 'square') => ({ group, src, alt, shape });
export const GALLERY = [
  g('Signature dishes', IMG.lambRack, 'Herb-crusted rack of lamb', 'tall'),
  g('Interior', IMG.heroRoom, 'Tables laid in the dining room', 'wide'),
  g('Chef preparation', IMG.chefTweezers, 'Finishing a plate with tweezers', 'square'),
  g('Atmosphere', IMG.glasses, 'A table set for dinner', 'tall'),
  g('Special events', IMG.candleTable, 'A long table set with plates and candles', 'wide'),
  g('Signature dishes', IMG.lobster, 'Lobster in butter sauce', 'square'),
  g('Chef preparation', IMG.chefHerbs, 'Garnishing with fresh herbs', 'tall'),
  g('Interior', IMG.room, 'White tablecloths under low light', 'square'),
  g('Signature dishes', IMG.tiramisu, 'Tiramisu in a glass dish', 'tall'),
  g('Atmosphere', IMG.candleFlowers, 'A candlelit dinner table', 'wide'),
  g('Special events', IMG.floralTable, 'Flowers and gold cutlery for a celebration', 'tall'),
  g('Chef preparation', IMG.chefSauce, 'Sauce poured over a plated steak', 'wide'),
  g('Interior', IMG.roomLights, 'Hanging lights over the dining room', 'tall'),
  g('Signature dishes', IMG.steakBlack, 'Grilled beef on black ceramic', 'wide'),
  g('Special events', IMG.formalTable, 'A table set for a formal dinner', 'square'),
  g('Chef preparation', IMG.grillTongs, 'Steak turned over the charcoal grill', 'tall'),
];
