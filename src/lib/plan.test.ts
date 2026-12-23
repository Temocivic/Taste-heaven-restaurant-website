import { describe, expect, it } from 'vitest';
import { buildPlan } from './plan';
import { MENU } from './seed';

describe('buildPlan', () => {
  it('stays within the budget and fills every course', () => {
    const plan = buildPlan(MENU, { appetite: 'full', budget: 5000, diet: '', drinks: 'alcohol-free' });
    expect(plan.overBudget).toBe(false);
    expect(plan.perPerson).toBeLessThanOrEqual(5000);
    expect(plan.courses.map((c) => c.course)).toEqual(['Starter', 'Seafood', 'Main course', 'Dessert', 'Alcohol-free drink']);
  });
  it('respects dietary needs and skips unavailable dishes', () => {
    const plan = buildPlan(MENU, { appetite: 'light', budget: 5000, diet: 'vegetarian', drinks: 'none' });
    expect(plan.courses.every((c) => c.dish.dietary.includes('vegetarian') && c.dish.available)).toBe(true);
  });
  it('reports courses that cannot be filled, and over-budget menus honestly', () => {
    const vegan = buildPlan(MENU, { appetite: 'full', budget: 10000, diet: 'vegan', drinks: 'none' });
    expect(vegan.missing).toContain('Main course');
    const cheap = buildPlan(MENU, { appetite: 'tasting', budget: 10, diet: '', drinks: 'none' });
    expect(cheap.overBudget).toBe(true);
  });
  it('offers different menus for different variants', () => {
    const o = { appetite: 'light', budget: 6000, diet: '', drinks: 'none' } as const;
    expect(buildPlan(MENU, o, 0).courses.map((c) => c.dish.id)).not.toEqual(buildPlan(MENU, o, 1).courses.map((c) => c.dish.id));
  });
  it('keeps menu item prices within the EGP range', () => {
    const prices = MENU.map((item) => item.price);
    expect(Math.min(...prices)).toBeGreaterThanOrEqual(460);
    expect(Math.max(...prices)).toBe(2600);
    expect(prices.every((price) => price >= 460)).toBe(true);
  });
});
