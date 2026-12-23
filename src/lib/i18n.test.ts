import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AR } from './ar';
import { loc, translate } from './i18n';

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) && !/\.test\.|seed\.ts|seed\.ar|\/ar\.ts$/.test(join(dir, f)) ? [join(dir, f)] : []));
const used = new Set<string>();
for (const f of [...files('src'), ...files('server')]) {
  for (const m of readFileSync(f, 'utf8').matchAll(/\bt\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g)) used.add((m[1] ?? m[2]).replace(/\\(["'])/g, '$1'));
}
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('Arabic localization', () => {
  it('has a translation for every string the interface uses', () => {
    const missing = [...used].filter((k) => !AR[k] && !/^[A-Z]\d$/.test(k));
    expect(missing).toEqual([]);
  });
  it('keeps the same {placeholders} in every translation', () => {
    const wrong = Object.entries(AR).filter(([k, v]) => vars(k).join() !== vars(v).join()).map(([k]) => k);
    expect(wrong).toEqual([]);
  });
  it('fills in values and falls back to English', () => {
    expect(translate('ar', '{n} guests', { n: 4 })).toBe('4 ضيوف');
    expect(translate('en', '{n} guests', { n: 4 })).toBe('4 guests');
    expect(translate('ar', 'A sentence nobody translated')).toBe('A sentence nobody translated');
  });
  it('prefers Arabic text stored in the database only in Arabic', () => {
    const dish = { name: 'Rack of Lamb', name_ar: 'ضلوع الضأن' };
    expect(loc(dish, 'name')).toBe('Rack of Lamb'); // tests run in English
  });
});
