import type { ControlMode, GraphicsQuality, StoryLevelDef } from '../game/config/gameConfig';
import { DEFAULT_HERO, getHeroDef } from '../game/config/heroRegistry';
import { DEFAULT_SKIN, SKINS } from '../game/config/skins';

const SAVE_KEY = 'web_rush_save_v1';

export interface HighScoreEntry {
  mode: string;
  score: number;
  distance: number;
  date: string;
}

export interface SaveData {
  coins: number;
  totalCoins: number;
  bestEndlessScore: number;
  bestEndlessDist: number;
  unlockedStoryLevel: number;
  storyStars: Record<number, number>;
  storyBestScore: Record<number, number>;
  timeAttackBestMs: Record<string, number>;
  unlockedSkins: string[];
  selectedSkin: string;
  unlockedHeroes: string[];
  selectedHero: string;
  achievements: string[];
  highScores: HighScoreEntry[];
  settings: {
    music: boolean;
    sfx: boolean;
    vibration: boolean;
    controlMode: ControlMode;
    quality: GraphicsQuality;
    reducedFlash: boolean;
    reducedShake: boolean;
  };
}

export function createDefaultSave(): SaveData {
  return {
    coins: 0,
    totalCoins: 0,
    bestEndlessScore: 0,
    bestEndlessDist: 0,
    unlockedStoryLevel: 1,
    storyStars: {},
    storyBestScore: {},
    timeAttackBestMs: {},
    unlockedSkins: [DEFAULT_SKIN],
    selectedSkin: DEFAULT_SKIN,
    unlockedHeroes: [DEFAULT_HERO],
    selectedHero: DEFAULT_HERO,
    achievements: [],
    highScores: [],
    settings: {
      music: true,
      sfx: true,
      vibration: true,
      controlMode: 'buttons',
      quality: 'high',
      reducedFlash: false,
      reducedShake: false,
    },
  };
}

function safeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
}

export function loadSave(): SaveData {
  const def = createDefaultSave();
  const store = safeStorage();
  if (!store) return def;
  try {
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...def,
      ...parsed,
      storyStars: { ...def.storyStars, ...(parsed.storyStars ?? {}) },
      storyBestScore: { ...def.storyBestScore, ...(parsed.storyBestScore ?? {}) },
      timeAttackBestMs: { ...def.timeAttackBestMs, ...(parsed.timeAttackBestMs ?? {}) },
      unlockedSkins: Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0 ? parsed.unlockedSkins : [DEFAULT_SKIN],
      unlockedHeroes:
        Array.isArray(parsed.unlockedHeroes) && parsed.unlockedHeroes.length > 0
          ? Array.from(new Set([DEFAULT_HERO, ...parsed.unlockedHeroes]))
          : [DEFAULT_HERO],
      selectedHero:
        typeof parsed.selectedHero === 'string' &&
        (parsed.selectedHero === DEFAULT_HERO || (Array.isArray(parsed.unlockedHeroes) && parsed.unlockedHeroes.includes(parsed.selectedHero)))
          ? parsed.selectedHero
          : DEFAULT_HERO,
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      highScores: Array.isArray(parsed.highScores) ? parsed.highScores : [],
      settings: { ...def.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return def;
  }
}

export function writeSave(data: SaveData): void {
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSave(): SaveData {
  const def = createDefaultSave();
  writeSave(def);
  return def;
}

export function unlockAchievement(save: SaveData, id: string): boolean {
  if (save.achievements.includes(id)) return false;
  save.achievements.push(id);
  // Check any skin unlocked by this achievement
  for (const skin of SKINS) {
    if (skin.unlock.type === 'achievement' && skin.unlock.id === id && !save.unlockedSkins.includes(skin.id)) {
      save.unlockedSkins.push(skin.id);
    }
  }
  writeSave(save);
  return true;
}

export function recordHighScore(save: SaveData, mode: string, score: number, distance: number): void {
  save.highScores.push({
    mode,
    score: Math.round(score),
    distance: Math.round(distance),
    date: new Date().toISOString().slice(0, 10),
  });
  save.highScores.sort((a, b) => b.score - a.score);
  save.highScores = save.highScores.slice(0, 10);
  writeSave(save);
}

/**
 * Total Rank Score calculated from Endless best, Story bests, Time Attack completions,
 * coins collected, and unlocked progression so pushing Rank in any mode opens new stories.
 */
export function getRankScore(save: SaveData): number {
  const storySum = Object.values(save.storyBestScore).reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
  const taBonus = Object.keys(save.timeAttackBestMs).length * 250;
  const clearBonus = Math.max(0, save.unlockedStoryLevel - 1) * 150;
  return Math.round(save.bestEndlessScore + storySum + save.totalCoins * 5 + taBonus + clearBonus);
}

export function getRankTier(rankScore: number): { name: string; color: number } {
  if (rankScore >= 12000) return { name: 'CITY GUARDIAN', color: 0xffd02c };
  if (rankScore >= 6800) return { name: 'SKYLINE ACE', color: 0xff9a5a };
  if (rankScore >= 3600) return { name: 'WEB SLINGER', color: 0x68ff9a };
  if (rankScore >= 1600) return { name: 'ROOFTOP RUNNER', color: 0x5ce0ff };
  if (rankScore >= 400) return { name: 'WALL-CRAWLER', color: 0x9ae8f6 };
  return { name: 'ROOKIE', color: 0xd8e4f8 };
}

export function isStoryLevelUnlocked(save: SaveData, lvl: Pick<StoryLevelDef, 'id' | 'requiredRank'>): boolean {
  if (lvl.id <= 1) return true;
  if (lvl.id <= save.unlockedStoryLevel) return true;
  return getRankScore(save) >= lvl.requiredRank;
}

export function unlockHero(save: SaveData, heroId: string): { ok: boolean; reason?: 'already_unlocked' | 'insufficient_coins' } {
  const hero = getHeroDef(heroId);
  if (save.unlockedHeroes.includes(hero.id)) {
    return { ok: false, reason: 'already_unlocked' };
  }
  if (save.coins < hero.unlockCost) {
    return { ok: false, reason: 'insufficient_coins' };
  }
  save.coins = Math.max(0, save.coins - hero.unlockCost);
  save.unlockedHeroes.push(hero.id);
  save.selectedHero = hero.id;
  writeSave(save);
  return { ok: true };
}

export function selectHero(save: SaveData, heroId: string): boolean {
  if (!save.unlockedHeroes.includes(heroId)) return false;
  save.selectedHero = heroId;
  writeSave(save);
  return true;
}
