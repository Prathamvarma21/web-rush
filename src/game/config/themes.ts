/**
 * Visual themes (time of day / weather).
 * The default 'day' theme uses neutral 0xffffff tints so our primary pixel-art
 * textures match the reference image colours with zero distortion.
 */
export type ThemeId = 'day' | 'sunset' | 'night' | 'industrial' | 'storm' | 'dawn';

export interface ThemeDef {
  id: ThemeId;
  skyTint: number;
  farTint: number;
  midTint: number;
  nearTint: number;
  buildingTint: number;
  cloudTint: number;
  stars: boolean;
  rain: boolean;
  lightning: boolean;
  wind: boolean;
}

export const THEMES: Record<ThemeId, ThemeDef> = {
  day: {
    id: 'day',
    skyTint: 0xffffff,
    farTint: 0xffffff,
    midTint: 0xffffff,
    nearTint: 0xffffff,
    buildingTint: 0xffffff,
    cloudTint: 0xffffff,
    stars: false,
    rain: false,
    lightning: false,
    wind: false,
  },
  sunset: {
    id: 'sunset',
    skyTint: 0xffb49a,
    farTint: 0xf4a89e,
    midTint: 0xd08ca2,
    nearTint: 0x8e6090,
    buildingTint: 0xffd8c2,
    cloudTint: 0xffcbb8,
    stars: false,
    rain: false,
    lightning: false,
    wind: false,
  },
  night: {
    id: 'night',
    skyTint: 0x24346a,
    farTint: 0x384a86,
    midTint: 0x28366c,
    nearTint: 0x1a2650,
    buildingTint: 0x9aa4c8,
    cloudTint: 0x5c6a98,
    stars: true,
    rain: false,
    lightning: false,
    wind: false,
  },
  industrial: {
    id: 'industrial',
    skyTint: 0xebd8b0,
    farTint: 0xd8c8a0,
    midTint: 0xb6a888,
    nearTint: 0x888070,
    buildingTint: 0xf4ebd4,
    cloudTint: 0xe0d4bc,
    stars: false,
    rain: false,
    lightning: false,
    wind: false,
  },
  storm: {
    id: 'storm',
    skyTint: 0x5c6e88,
    farTint: 0x627490,
    midTint: 0x4d5e7a,
    nearTint: 0x364660,
    buildingTint: 0xa8b4c8,
    cloudTint: 0x8894a8,
    stars: false,
    rain: true,
    lightning: true,
    wind: true,
  },
  dawn: {
    id: 'dawn',
    skyTint: 0xf0c2d8,
    farTint: 0xe6b6d0,
    midTint: 0xb48ec0,
    nearTint: 0x7a68a0,
    buildingTint: 0xf8e2ec,
    cloudTint: 0xffd8e8,
    stars: false,
    rain: false,
    lightning: false,
    wind: false,
  },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
