/**
 * Shared frame layout, animation definitions and hand attachment anchors for the
 * 10 modular 64x64 hero sprite sheets under public/assets/characters/.
 */
export const HERO_FRAME_W = 64;
export const HERO_FRAME_H = 64;
/** Ground baseline in frame pixels (feet rest on y = 56). */
export const HERO_GROUND_Y = 56;
/** Physics origin within a 64x64 frame (horizontally centred, body centre at y=38). */
export const HERO_ORIGIN_X = 32;
export const HERO_ORIGIN_Y = 38;

export interface HeroSheetDef {
  key: string;
  file: string;
  frames: number;
  width: number;
  height: number;
}

export interface HeroAnimConfig {
  key: string;
  sheetKey: string;
  start: number;
  end: number;
  frameRate: number;
  repeat: number;
}

export const HERO_SHEETS: readonly HeroSheetDef[] = [
  { key: 'hero_idle', file: 'characters/hero_idle.png', frames: 4, width: 256, height: 64 },
  { key: 'hero_run', file: 'characters/hero_run.png', frames: 8, width: 512, height: 64 },
  { key: 'hero_jump', file: 'characters/hero_jump.png', frames: 6, width: 384, height: 64 },
  { key: 'hero_fall', file: 'characters/hero_fall.png', frames: 4, width: 256, height: 64 },
  { key: 'hero_shoot', file: 'characters/hero_shoot.png', frames: 4, width: 256, height: 64 },
  { key: 'hero_swing', file: 'characters/hero_swing.png', frames: 8, width: 512, height: 64 },
  { key: 'hero_climb', file: 'characters/hero_climb.png', frames: 6, width: 384, height: 64 },
  { key: 'hero_slide', file: 'characters/hero_slide.png', frames: 3, width: 192, height: 64 },
  { key: 'hero_land', file: 'characters/hero_land.png', frames: 4, width: 256, height: 64 },
  { key: 'hero_hurt_death', file: 'characters/hero_hurt_death.png', frames: 8, width: 512, height: 64 },
] as const;

export const HERO_ANIMS: readonly HeroAnimConfig[] = [
  { key: 'idle', sheetKey: 'hero_idle', start: 0, end: 3, frameRate: 6, repeat: -1 },
  { key: 'walk', sheetKey: 'hero_run', start: 0, end: 7, frameRate: 10, repeat: -1 },
  { key: 'run', sheetKey: 'hero_run', start: 0, end: 7, frameRate: 16, repeat: -1 },
  { key: 'jump', sheetKey: 'hero_jump', start: 0, end: 5, frameRate: 14, repeat: 0 },
  { key: 'fall', sheetKey: 'hero_fall', start: 0, end: 3, frameRate: 9, repeat: -1 },
  { key: 'shoot', sheetKey: 'hero_shoot', start: 0, end: 3, frameRate: 18, repeat: 0 },
  { key: 'swing', sheetKey: 'hero_swing', start: 0, end: 7, frameRate: 12, repeat: -1 },
  { key: 'climb', sheetKey: 'hero_climb', start: 0, end: 5, frameRate: 12, repeat: -1 },
  { key: 'slide', sheetKey: 'hero_slide', start: 0, end: 2, frameRate: 9, repeat: -1 },
  { key: 'land', sheetKey: 'hero_land', start: 0, end: 3, frameRate: 16, repeat: 0 },
  { key: 'hurt', sheetKey: 'hero_hurt_death', start: 0, end: 2, frameRate: 12, repeat: 0 },
  { key: 'death', sheetKey: 'hero_hurt_death', start: 3, end: 7, frameRate: 10, repeat: 0 },
] as const;

/** Fixed hand pixel anchor inside every 64x64 swing frame (facing right). */
export const SWING_HAND_LOCAL: readonly [number, number] = [44, 10];
/** Hand pixel anchor per frame for the 4-frame web-shoot sheet (facing right). */
export const SHOOT_HAND_LOCAL: ReadonlyArray<readonly [number, number]> = [
  [36, 28],
  [42, 20],
  [48, 14],
  [46, 12],
];
