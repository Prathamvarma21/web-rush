import type { ControlMode, GraphicsQuality } from '../game/config/gameConfig';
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
  achievements: string[];
  highScores: HighScoreEntry[];
  settings: {
    music: boolean;
    sfx: boolean;
    vibration: boolean;
    controlMode: ControlMode;
    quality: GraphicsQuality;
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
    achievements: [],
    highScores: [],
    settings: {
      music: true,
      sfx: true,
      vibration: true,
      controlMode: 'buttons',
      quality: 'high',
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
