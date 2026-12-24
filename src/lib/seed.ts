import { IMG } from './images';
import { CATEGORY_AR, DISH_AR, OFFER_AR } from './seed.ar';
import type { Category, DayHours, Dietary, MenuItem, Offer, RestaurantInfo, RestaurantTable } from './types';

const cat = (id: string, name: string, i: number): Category => ({ id, name, name_ar: CATEGORY_AR[name], slug: id, sort_order: i });
export const CATEGORIES: Category[] = [
  cat('starters', 'Starters', 1), cat('mains', 'Main Courses', 2), cat('seafood', 'Seafood', 3),
  cat('steak', 'Steak & Grills', 4), cat('pasta', 'Pasta', 5), cat('desserts', 'Desserts', 6),
  cat('beverages', 'Beverages', 7),
];

type Flags = { sig?: boolean; rec?: boolean; special?: boolean; out?: boolean };
let order = 0;
function item(category_id: string, name: string, price: number, image_url: string, description: string, ingredients: string, dietary: Dietary[], f: Flags = {}): MenuItem {
  const slug = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const [name_ar, description_ar, ingredients_ar] = DISH_AR[name];
  return { id: slug, slug, name, name_ar, description_ar, ingredients_ar: ingredients_ar.split('، '), price, category_id, image_url, description, ingredients: ingredients.split(', '), dietary,
    signature: !!f.sig, chef_recommended: !!f.rec, chef_special: !!f.special, available: !f.out, sort_order: ++order };
}

export const MENU: MenuItem[] = [
  item('starters', 'Heaven Garden', 780, IMG.leafDish, 'Young vegetables and herbs picked that morning, set over a light almond cream with cold-pressed herb oil.', 'Seasonal vegetables, Almond cream, Chervil, Nasturtium, Herb oil', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free', 'contains-nuts'], { rec: true }),
  item('starters', 'Velvet Pumpkin Velouté', 670, IMG.soup, 'Roasted pumpkin blended to silk, finished with brown butter and toasted seeds.', 'Pumpkin, Brown butter, Shallot, Nutmeg, Pumpkin seeds', ['vegetarian', 'gluten-free']),
  item('starters', 'Cured Beef & Aged Parmesan', 900, IMG.curedSalad, 'Thinly sliced house-cured beef with bitter leaves, sourdough crisps and thirty-month Parmesan.', 'Cured beef, Parmesan, Radicchio, Sourdough, Lemon dressing', []),
  item('starters', 'Oysters on Ice', 950, IMG.oysters, 'Six oysters opened to order with shallot mignonette and lemon.', 'Oysters, Shallot, Citrus vinegar, Lemon, Black pepper', ['pescatarian', 'gluten-free', 'dairy-free']),

  item('mains', 'Rack of Lamb', 1810, IMG.lambRack, 'Herb-crusted lamb roasted pink, with smoked aubergine and a rosemary jus.', 'Lamb rack, Aubergine, Rosemary, Garlic, Breadcrumb, Lamb jus', [], { sig: true, rec: true }),
  item('mains', 'Honey-Lacquered Duck', 1630, IMG.duck, 'Dry-aged duck breast lacquered with wildflower honey, baby carrots and charred greens.', 'Duck breast, Wildflower honey, Carrot, Pak choi, Five spice', ['gluten-free', 'dairy-free']),
  item('mains', 'Wild Mushroom & Black Truffle', 1410, IMG.blackBowl, 'Forest mushrooms, soft polenta and shaved black truffle.', 'Wild mushrooms, Black truffle, Polenta, Thyme, Mascarpone', ['vegetarian', 'gluten-free'], { special: true, rec: true }),

  item('seafood', 'Glazed Salmon', 1460, IMG.salmon, 'Slow-cooked salmon with a bright tomato and herb salsa.', 'Salmon, Tomato, Caper, Dill, Olive oil, Lemon', ['pescatarian', 'gluten-free', 'dairy-free']),
  item('seafood', 'Butter-Poached Lobster', 2200, IMG.lobster, 'Lobster poached gently in cultured butter with a light shellfish emulsion.', 'Lobster, Cultured butter, Shellfish stock, Tarragon, Lemon', ['pescatarian', 'gluten-free'], { sig: true, rec: true }),
  item('seafood', 'Sea Bass with Spring Asparagus', 1690, IMG.seaBass, 'Crisp-skinned sea bass, asparagus, pickled onion and beurre blanc.', 'Sea bass, Asparagus, Red onion, Lemon, Butter', ['pescatarian', 'gluten-free']),
  item('seafood', 'Gratinated Scallops', 1240, IMG.scallops, 'Scallops baked in their shells under an aged cheese crust with lime.', 'Scallops, Gruyère, Lime, Parsley, Garlic butter', ['pescatarian', 'gluten-free']),

  item('steak', 'Heaven Fire Ribeye', 2600, IMG.steakBlack, '400 g dry-aged ribeye over charcoal, finished with smoked salt and bone marrow butter.', 'Dry-aged ribeye, Bone marrow, Smoked salt, Butter, Black garlic', ['gluten-free'], { sig: true, rec: true }),
  item('steak', 'Charred Sirloin & Garden Leaves', 1920, IMG.steakGreens, 'Seared sirloin, rested and sliced over peppery leaves with shallot dressing.', 'Sirloin, Rocket, Watercress, Shallot, Sherry vinegar', ['gluten-free', 'dairy-free']),
  item('steak', 'Grilled Lamb Chops', 1750, IMG.lambChops, 'Charcoal lamb chops with mint, sumac and preserved lemon.', 'Lamb chops, Mint, Sumac, Preserved lemon, Olive oil', ['gluten-free', 'dairy-free']),

  item('pasta', 'Truffle Fettuccine', 1270, IMG.fettuccine, 'Hand-rolled fettuccine, Parmesan emulsion and black truffle shaved at the table.', 'Egg pasta, Black truffle, Parmesan, Butter', ['vegetarian'], { sig: true }),
  item('pasta', 'Lobster Tagliatelle', 1520, IMG.tagliatelle, 'Tagliatelle folded through a slow lobster bisque with cherry tomato.', 'Egg pasta, Lobster, Cherry tomato, Cream, Basil', ['pescatarian']),
  item('pasta', 'San Marzano Rigatoni', 980, IMG.pastaSauce, 'Rigatoni in a long-simmered tomato sauce with basil and olive oil.', 'Durum pasta, San Marzano tomato, Basil, Garlic, Olive oil', ['vegan', 'vegetarian', 'dairy-free']),

  item('desserts', 'Heaven Tiramisu', 670, IMG.tiramisu, 'Mascarpone cream, espresso-soaked sponge and bitter cocoa, set overnight.', 'Mascarpone, Espresso, Egg, Savoiardi, Cocoa', ['vegetarian'], { sig: true, rec: true }),
  item('desserts', 'Dark Chocolate Heart', 750, IMG.chocolate, 'Seventy percent chocolate mousse with raspberries and cocoa nib.', 'Dark chocolate, Raspberry, Cream, Cocoa nib', ['vegetarian', 'gluten-free'], { special: true }),
  item('desserts', 'Citrus & Olive Oil', 610, IMG.citrusDessert, 'Poached citrus, olive oil sponge and a sharp orange syrup.', 'Orange, Olive oil, Almond flour, Sugar, Egg', ['vegetarian', 'gluten-free', 'dairy-free', 'contains-nuts']),

  item('beverages', 'Rosemary Citrus Cooler', 500, IMG.cocktailRosemary, 'Citrus, rosemary and tonic over hand-cut ice.', 'Lemon, Lime, Rosemary, Tonic', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free']),
  item('beverages', 'Strawberry Rose Cooler', 500, IMG.cocktailPink, 'Fresh strawberry, rose water and soda.', 'Strawberry, Rose water, Lime, Soda', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free']),
  item('beverages', 'Blood Orange Pressé', 470, IMG.cocktailOrange, 'Pressed blood orange with a dried citrus wheel.', 'Blood orange, Rosemary, Sparkling water', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'], { out: true }),
  item('beverages', 'Still Water', 180, IMG.stillWater, 'Chilled still mineral water.', 'Mineral water', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free']),
  item('beverages', 'Sparkling Water', 250, IMG.sparklingWater, 'Chilled sparkling mineral water with a slice of lemon.', 'Sparkling mineral water, Lemon', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free']),
  item('beverages', 'Cola', 220, IMG.cola, 'Classic cola served over ice.', 'Cola, Ice', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free']),
  item('beverages', 'Lemon-Lime Soda', 220, IMG.lemonLimeSoda, 'Crisp lemon and lime soda served over ice.', 'Lemon-lime soda, Ice', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free']),
  item('beverages', 'Orange Soda', 220, IMG.orangeSoda, 'Sweet orange soda served over ice.', 'Orange soda, Ice', ['vegan', 'vegetarian', 'gluten-free', 'dairy-free']),
];

const t = (id: string, seats: number, min_party: number, area: RestaurantTable['area']): RestaurantTable => ({ id, label: id, seats, min_party, area, active: true });
export const TABLES: RestaurantTable[] = [
  t('M1', 2, 1, 'main'), t('M2', 2, 1, 'main'), t('M3', 4, 2, 'main'), t('M4', 4, 2, 'main'), t('M5', 6, 4, 'main'), t('M6', 8, 5, 'main'),
  t('W1', 2, 1, 'window'), t('W2', 2, 1, 'window'), t('W3', 4, 2, 'window'),
  t('T1', 2, 1, 'terrace'), t('T2', 4, 2, 'terrace'), t('T3', 6, 3, 'terrace'),
  t('P1', 14, 6, 'private'),
];

/** weekday: 0 = Sunday */
export const HOURS: DayHours[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday, closed: weekday === 1, open: weekday === 5 || weekday === 6 ? '17:00' : '18:00',
  last_seating: weekday === 5 || weekday === 6 ? '22:30' : '21:30',
}));

/** Placeholder contact details. Change them in Admin → Restaurant info. */
export const INFO: RestaurantInfo = {
  address: '12 Example Avenue', city: 'Your City', phone: '+1 (555) 010-0142', email: 'reservations@tasteheaven.example',
  instagram: 'https://www.instagram.com/', facebook: 'https://www.facebook.com/', x: 'https://x.com/',
  dining_minutes: 120, slot_minutes: 30, auto_confirm_max_party: 6, max_party: 14, booking_window_days: 90, avg_spend: 4200,
  latitude: 30.0444, longitude: 31.2357, // Cairo; set your own in Admin → Restaurant info
};

export const OFFERS: Offer[] = [
  { id: 'winter-tasting', title: 'Winter truffle evenings', description: 'A five-course truffle menu, served Tuesday to Thursday.', title_ar: OFFER_AR.title, description_ar: OFFER_AR.description, valid_until: '2027-02-28', active: true },
];
