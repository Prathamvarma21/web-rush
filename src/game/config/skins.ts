/**
 * Unlockable hero skins. All skins preserve the dark pixel outlines and large
 * expressive white/accent eye lenses of the original masked hero while
 * re-mapping the base crimson-and-blue costume palette cleanly at runtime.
 */
export interface SkinPalette {
  outline: string;
  suit: string;
  suitShade: string;
  suitLight: string;
  legs: string;
  legsShade: string;
  boots: string;
  bootsShade: string;
  eyes: string;
  eyeLight: string;
  emblem: string;
}

export type SkinUnlock =
  | { type: 'default' }
  | { type: 'coins'; cost: number }
  | { type: 'achievement'; id: string };

export interface SkinDef {
  id: string;
  name: string;
  description: string;
  unlock: SkinUnlock;
  palette: SkinPalette;
}

export const SKINS: readonly SkinDef[] = [
  {
    id: 'crimson',
    name: 'CRIMSON RUSH',
    description: 'The original red-and-blue city swinger.',
    unlock: { type: 'default' },
    palette: {
      outline: '#120e1c',
      suit: '#dc2628',
      suitShade: '#96141e',
      suitLight: '#f85c48',
      legs: '#244ec8',
      legsShade: '#162e84',
      boots: '#dc2628',
      bootsShade: '#96141e',
      eyes: '#f2f6ff',
      eyeLight: '#ffffff',
      emblem: '#120e1c',
    },
  },
  {
    id: 'midnight',
    name: 'MIDNIGHT',
    description: 'Stealth suit for night patrols.',
    unlock: { type: 'coins', cost: 300 },
    palette: {
      outline: '#0d0b18',
      suit: '#323a5c',
      suitShade: '#1c2038',
      suitLight: '#5a6696',
      legs: '#181a2c',
      legsShade: '#0d0e1a',
      boots: '#323a5c',
      bootsShade: '#1c2038',
      eyes: '#d8ffff',
      eyeLight: '#ffffff',
      emblem: '#48f0ff',
    },
  },
  {
    id: 'emerald',
    name: 'EMERALD',
    description: 'Fresh green for fast routes.',
    unlock: { type: 'coins', cost: 600 },
    palette: {
      outline: '#101816',
      suit: '#20a456',
      suitShade: '#126a38',
      suitLight: '#62dc8e',
      legs: '#1e2634',
      legsShade: '#10141e',
      boots: '#20a456',
      bootsShade: '#126a38',
      eyes: '#fff8d0',
      eyeLight: '#ffffff',
      emblem: '#101816',
    },
  },
  {
    id: 'solar',
    name: 'SOLAR FLARE',
    description: 'Burns bright on every swing.',
    unlock: { type: 'coins', cost: 1000 },
    palette: {
      outline: '#1c0d14',
      suit: '#ff8a1e',
      suitShade: '#c05610',
      suitLight: '#ffc478',
      legs: '#b81e30',
      legsShade: '#761020',
      boots: '#ffd23c',
      bootsShade: '#c48a10',
      eyes: '#ffffff',
      eyeLight: '#ffffff',
      emblem: '#1c0d14',
    },
  },
  {
    id: 'frost',
    name: 'FROST',
    description: 'Unlocked by clearing level 5.',
    unlock: { type: 'achievement', id: 'story_5' },
    palette: {
      outline: '#10182a',
      suit: '#d8ecff',
      suitShade: '#98bce0',
      suitLight: '#ffffff',
      legs: '#3270d2',
      legsShade: '#1e4896',
      boots: '#3270d2',
      bootsShade: '#1e4896',
      eyes: '#48e0ff',
      eyeLight: '#ffffff',
      emblem: '#1e4896',
    },
  },
  {
    id: 'shadow',
    name: 'SHADOW',
    description: 'Unlocked by reaching 1000 m in Endless.',
    unlock: { type: 'achievement', id: 'endless_1000' },
    palette: {
      outline: '#090910',
      suit: '#3c3c4a',
      suitShade: '#22222e',
      suitLight: '#64647e',
      legs: '#22222e',
      legsShade: '#121218',
      boots: '#8a2be2',
      bootsShade: '#581898',
      eyes: '#ff4868',
      eyeLight: '#ffd0d8',
      emblem: '#ff4868',
    },
  },
  {
    id: 'neon',
    name: 'NEON',
    description: 'Unlocked with a Time Attack gold medal.',
    unlock: { type: 'achievement', id: 'ta_gold' },
    palette: {
      outline: '#100c28',
      suit: '#ff2fa0',
      suitShade: '#b01870',
      suitLight: '#ff88d0',
      legs: '#1c1844',
      legsShade: '#0e0b28',
      boots: '#2affd8',
      bootsShade: '#14a88e',
      eyes: '#d8fff6',
      eyeLight: '#ffffff',
      emblem: '#2affd8',
    },
  },
  {
    id: 'gold',
    name: 'GOLDEN GUARDIAN',
    description: 'Unlocked by completing the story.',
    unlock: { type: 'achievement', id: 'story_10' },
    palette: {
      outline: '#1b1024',
      suit: '#ecb424',
      suitShade: '#a87416',
      suitLight: '#fff2a8',
      legs: '#1a1a26',
      legsShade: '#0c0c14',
      boots: '#ecb424',
      bootsShade: '#a87416',
      eyes: '#ffffff',
      eyeLight: '#ffffff',
      emblem: '#1a1a26',
    },
  },
];

export const DEFAULT_SKIN = 'crimson';

export function getSkin(id: string): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
