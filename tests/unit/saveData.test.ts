import { describe, expect, it, beforeEach } from 'vitest';
import { createDefaultSave, loadSave, recordHighScore, resetSave, unlockAchievement, writeSave } from '../../src/storage/saveData';

function mockLocalStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { window: { localStorage: Storage } }).window = {
    localStorage: {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (k: string) => store.get(k) ?? null,
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      removeItem: (k: string) => {
        store.delete(k);
      },
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  };
}

describe('SaveData localStorage persistence & progression', () => {
  beforeEach(() => {
    mockLocalStorage();
    resetSave();
  });

  it('persists coins, scores, settings and unlocked skins across reloads', () => {
    const save = createDefaultSave();
    save.coins = 450;
    save.settings.controlMode = 'onetouch';
    save.settings.quality = 'perf';
    unlockAchievement(save, 'story_5');
    recordHighScore(save, 'endless', 2450, 410);
    writeSave(save);

    const loaded = loadSave();
    expect(loaded.coins).toBe(450);
    expect(loaded.settings.controlMode).toBe('onetouch');
    expect(loaded.settings.quality).toBe('perf');
    expect(loaded.unlockedSkins).toContain('frost');
    expect(loaded.highScores[0].score).toBe(2450);
  });

  it('resets progress cleanly', () => {
    const save = loadSave();
    save.coins = 999;
    writeSave(save);
    const cleared = resetSave();
    expect(cleared.coins).toBe(0);
    expect(loadSave().coins).toBe(0);
  });
});
