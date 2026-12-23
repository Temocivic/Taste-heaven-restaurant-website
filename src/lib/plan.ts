/** "Design your evening": builds a course-by-course menu from the live menu, within a budget and dietary need. */
import type { Dietary, MenuItem } from './types';

export type Appetite = 'light' | 'full' | 'tasting';
export type Drinks = 'none' | 'alcohol-free';
export interface PlanOptions { appetite: Appetite; budget: number; diet: Dietary | ''; drinks: Drinks; }
export interface Course { course: string; dish: MenuItem }
export interface Plan { courses: Course[]; perPerson: number; overBudget: boolean; missing: string[] }

/** Each course lists the menu categories it may draw from. */
const COURSES: Record<string, string[]> = {
  Starter: ['starters'], Pasta: ['pasta'], Seafood: ['seafood'], 'Main course': ['mains', 'steak'], Dessert: ['desserts'],
  'Alcohol-free drink': ['beverages'],
};
const MENUS: Record<Appetite, string[]> = {
  light: ['Starter', 'Main course', 'Dessert'],
  full: ['Starter', 'Seafood', 'Main course', 'Dessert'],
  tasting: ['Starter', 'Pasta', 'Seafood', 'Main course', 'Dessert'],
};
export const courseNames = (o: Pick<PlanOptions, 'appetite' | 'drinks'>) =>
  [...MENUS[o.appetite], ...(o.drinks === 'alcohol-free' ? ['Alcohol-free drink'] : [])];

const score = (d: MenuItem) => (d.signature ? 3 : 0) + (d.chef_recommended ? 2 : 0) + (d.chef_special ? 1 : 0);

/** Returns the best menu that fits the budget. `variant` 0 is the best; higher numbers give the next-best alternatives. */
export function buildPlan(menu: MenuItem[], o: PlanOptions, variant = 0): Plan {
  const names = courseNames(o), missing: string[] = [];
  const pools: [string, MenuItem[]][] = [];
  for (const name of names) {
    const pool = menu.filter((m) => m.available && COURSES[name].includes(m.category_id) && (!o.diet || m.dietary.includes(o.diet)));
    if (pool.length) pools.push([name, pool.sort((a, b) => score(b) - score(a) || a.price - b.price).slice(0, 6)]); else missing.push(name);
  }
  let combos: { courses: Course[]; total: number; points: number }[] = [{ courses: [], total: 0, points: 0 }];
  for (const [course, pool] of pools) combos = combos.flatMap((c) => pool.map((dish) => ({ courses: [...c.courses, { course, dish }], total: c.total + dish.price, points: c.points + score(dish) })));
  const within = combos.filter((c) => c.total <= o.budget).sort((a, b) => b.points - a.points || b.total - a.total);
  const ranked = within.length ? within : combos.sort((a, b) => a.total - b.total);
  const pick = ranked[variant % Math.max(1, Math.min(ranked.length, 12))];
  if (!pick) return { courses: [], perPerson: 0, overBudget: false, missing };
  return { courses: pick.courses, perPerson: pick.total, overBudget: pick.total > o.budget, missing };
}
