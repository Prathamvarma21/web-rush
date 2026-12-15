import { describe, expect, it, beforeEach } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { HEROES, HERO_SHEET_SPECS, EFFECT_TEXTURES } from '../../src/game/config/heroRegistry';
import { createDefaultSave, loadSave, selectHero, unlockHero } from '../../src/storage/saveData';

const ROOT = resolve(import.meta.dirname, '../..');

describe('Multiverse Hero Registry, Assets, Unlocking & Save Migration', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as unknown as { window: { localStorage: Storage } }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => store.clear(),
        key: (i: number) => Array.from(store.keys())[i] ?? null,
        get length() {
          return store.size;
        },
      },
    };
  });

  it('defines all 10 heroes with unique movement types and exact unlock costs', () => {
    expect(HEROES).toHaveLength(10);
    const costs = HEROES.map((h) => h.unlockCost);
    expect(costs).toEqual([0, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 5000]);
    const movements = new Set(HEROES.map((h) => h.movementType));
    expect(movements.size).toBe(10);
  });

  it('has all 9 new hero sprite sheets, Goku SSJ, 12 effects, and 10 UI icons on disk', () => {
    for (const hero of HEROES) {
      expect(existsSync(resolve(ROOT, 'public/assets/ui/multiverse', `icon_${hero.id}.png`))).toBe(true);
      if (hero.id === 'crimson') continue;
      for (const spec of HERO_SHEET_SPECS) {
        expect(existsSync(resolve(ROOT, 'public/assets/heroes', hero.id, spec.file))).toBe(true);
      }
    }
    for (const spec of HERO_SHEET_SPECS) {
      expect(existsSync(resolve(ROOT, 'public/assets/heroes/goku_ssj', spec.file))).toBe(true);
    }
    for (const fx of EFFECT_TEXTURES) {
      expect(existsSync(resolve(ROOT, 'public/assets/ui/multiverse', `${fx}.png`))).toBe(true);
    }
  });

  it('prevents duplicate purchases, negative coins, and switching to locked heroes', () => {
    const save = createDefaultSave();
    save.coins = 600;

    expect(selectHero(save, 'luffy')).toBe(false);
    expect(unlockHero(save, 'yuji')).toEqual({ ok: false, reason: 'insufficient_coins' });
    expect(save.coins).toBe(600);

    expect(unlockHero(save, 'luffy')).toEqual({ ok: true });
    expect(save.coins).toBe(100);
    expect(save.selectedHero).toBe('luffy');

    expect(unlockHero(save, 'luffy')).toEqual({ ok: false, reason: 'already_unlocked' });
    expect(save.coins).toBe(100);

    expect(selectHero(save, 'crimson')).toBe(true);
    expect(save.selectedHero).toBe('crimson');
    expect(selectHero(save, 'luffy')).toBe(true);
    expect(save.selectedHero).toBe('luffy');
  });

  it('migrates legacy save data without resetting coins, story progress, or high scores', () => {
    window.localStorage.setItem(
      'web_rush_save_v1',
      JSON.stringify({
        coins: 2500,
        unlockedStoryLevel: 8,
        bestEndlessScore: 9400,
      }),
    );
    const migrated = loadSave();
    expect(migrated.coins).toBe(2500);
    expect(migrated.unlockedStoryLevel).toBe(8);
    expect(migrated.bestEndlessScore).toBe(9400);
    expect(migrated.unlockedHeroes).toEqual(['crimson']);
    expect(migrated.selectedHero).toBe('crimson');
  });
});
