/**
 * Master asset build script: generates all 41 original pixel-art PNG assets,
 * retro bitmap fonts, chiptune audio assets, and writes src/game/config/assetManifest.ts.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { buildAllHeroSheets } from './art/hero64';
import { buildAllEnemies } from './art/enemies64';
import { buildAllBuildingsAndTiles } from './art/buildings64';
import { buildAllBackgroundsAndMenus, CLOUD_RECTS } from './art/backgrounds64';
import { buildAllUiAndEffects, HUD_RECTS, CONTROL_RECTS } from './art/uiAndEffects';
import { buildSmallFont, buildBigFont } from './art/font';
import { generateAllAudio } from './audio/sfx';
import {
  HERO_FRAME_W,
  HERO_FRAME_H,
  HERO_GROUND_Y,
  HERO_ORIGIN_X,
  HERO_ORIGIN_Y,
  SWING_HAND_LOCAL,
  SHOOT_HAND_LOCAL,
} from '../src/game/animations/heroFrames';

const ROOT = resolve(import.meta.dirname, '..');
const ASSET_DIR = resolve(ROOT, 'public/assets');

function saveText(relPath: string, content: string) {
  const full = resolve(ASSET_DIR, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

const manifestEntries: Array<{
  key: string;
  path: string;
  category: string;
  width: number;
  height: number;
  frameWidth?: number;
  frameHeight?: number;
  frames?: number;
}> = [];

function emit(
  key: string,
  relPath: string,
  category: string,
  canvas: { w: number; h: number; save: (p: string) => void },
  frameWidth?: number,
  frameHeight?: number,
  frames?: number,
) {
  const full = resolve(ASSET_DIR, relPath);
  canvas.save(full);
  manifestEntries.push({
    key,
    path: `assets/${relPath}`,
    category,
    width: canvas.w,
    height: canvas.h,
    ...(frameWidth !== undefined ? { frameWidth, frameHeight, frames } : {}),
  });
}

// 1. Hero sprite sheets (10)
const heroSheets = buildAllHeroSheets();
for (const [key, canvas] of Object.entries(heroSheets)) {
  const frames = Math.round(canvas.w / HERO_FRAME_W);
  emit(key, `characters/${key}.png`, 'hero', canvas, HERO_FRAME_W, HERO_FRAME_H, frames);
}

// 2. Enemy sprite sheets (3)
const enemies = buildAllEnemies();
for (const [key, canvas] of Object.entries(enemies)) {
  emit(key, `characters/${key}.png`, 'enemy', canvas, 64, 64, Math.round(canvas.w / 64));
}

// 3. Buildings, Tiles & Rooftop Props (12)
const buildings = buildAllBuildingsAndTiles();
for (const [key, canvas] of Object.entries(buildings)) {
  if (key === 'tile_rooftop_cornice' || key === 'tile_building_edges' || key === 'tile_platforms') {
    emit(key, `buildings/${key}.png`, 'tile', canvas, 32, 32, Math.round(canvas.w / 32));
  } else if (key === 'rooftop_props') {
    emit(key, `buildings/${key}.png`, 'props', canvas, 128, 128, 8);
  } else if (key.startsWith('tile_')) {
    emit(key, `buildings/${key}.png`, 'tile', canvas);
  } else {
    emit(key, `buildings/${key}.png`, 'building', canvas);
  }
}

// 4. Parallax & Menu Backgrounds + Splash Screen (9: 8 in backgrounds/, splash in icons/)
const bgs = buildAllBackgroundsAndMenus();
for (const [key, canvas] of Object.entries(bgs)) {
  if (key === 'splash_screen') {
    emit(key, `icons/${key}.png`, 'branding', canvas);
  } else {
    emit(key, `backgrounds/${key}.png`, 'background', canvas);
  }
}

// 5. Collectibles, VFX, UI Sheets, Logo & App Icon (7: 6 in ui/, icon in icons/)
const uiAndFx = buildAllUiAndEffects();
for (const [key, canvas] of Object.entries(uiAndFx)) {
  if (key === 'app_icon') {
    emit(key, `icons/${key}.png`, 'branding', canvas);
  } else if (key === 'collectibles' || key === 'vfx_movement' || key === 'vfx_arcade') {
    emit(key, `ui/${key}.png`, key === 'collectibles' ? 'collectible' : 'vfx', canvas, 32, 32, 32);
  } else {
    emit(key, `ui/${key}.png`, key === 'logo_web_rush' ? 'branding' : 'ui', canvas);
  }
}

// 6. Bitmap Fonts for crisp dynamic HUD/menu typography
const smallFont = buildSmallFont();
smallFont.atlas.save(resolve(ASSET_DIR, 'ui/font.png'));
saveText('ui/font.xml', smallFont.xml);

const bigFont = buildBigFont();
bigFont.atlas.save(resolve(ASSET_DIR, 'ui/font_big.png'));
saveText('ui/font_big.xml', bigFont.xml);

// 7. Chiptune Audio SFX + Looping BGM
const audioFiles = generateAllAudio(resolve(ASSET_DIR, 'audio'));

// 8. Emit src/game/config/assetManifest.ts
const manifestSrc = `/**
 * Auto-generated asset manifest produced by tools/generate-assets.ts.
 * Describes all 41 primary pixel-art assets, frame layouts, hand anchors and UI crop rects.
 */
export interface AssetEntry {
  readonly key: string;
  readonly path: string;
  readonly category: string;
  readonly width: number;
  readonly height: number;
  readonly frameWidth?: number;
  readonly frameHeight?: number;
  readonly frames?: number;
}

export interface CropRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const ASSET_MANIFEST: readonly AssetEntry[] = ${JSON.stringify(manifestEntries, null, 2)} as const;

export const HERO_METRICS = {
  frameWidth: ${HERO_FRAME_W},
  frameHeight: ${HERO_FRAME_H},
  groundBaselineY: ${HERO_GROUND_Y},
  originX: ${HERO_ORIGIN_X},
  originY: ${HERO_ORIGIN_Y},
  swingHandLocal: [${SWING_HAND_LOCAL[0]}, ${SWING_HAND_LOCAL[1]}] as const,
  shootHandLocal: ${JSON.stringify(SHOOT_HAND_LOCAL)} as ReadonlyArray<readonly [number, number]>,
} as const;

export const HUD_CROPS: Readonly<Record<string, CropRect>> = ${JSON.stringify(HUD_RECTS, null, 2)} as const;

export const CONTROL_CROPS: Readonly<Record<string, CropRect>> = ${JSON.stringify(CONTROL_RECTS, null, 2)} as const;

export const CLOUD_CROPS: ReadonlyArray<CropRect & { readonly key: string }> = ${JSON.stringify(CLOUD_RECTS, null, 2)} as const;

export const ROOFTOP_PROP_KEYS = [
  'prop_water_tank',
  'prop_ac_unit',
  'prop_chimney',
  'prop_antenna',
  'prop_satellite_dish',
  'prop_vent_duct',
  'prop_access_door',
  'prop_warning_barrier',
] as const;

export const AUDIO_MANIFEST = [
  { key: 'sfx_jump', path: 'assets/audio/jump.wav' },
  { key: 'sfx_shoot', path: 'assets/audio/shoot.wav' },
  { key: 'sfx_attach', path: 'assets/audio/attach.wav' },
  { key: 'sfx_release', path: 'assets/audio/release.wav' },
  { key: 'sfx_wind', path: 'assets/audio/wind.wav' },
  { key: 'sfx_land', path: 'assets/audio/land.wav' },
  { key: 'sfx_coin', path: 'assets/audio/coin.wav' },
  { key: 'sfx_hurt', path: 'assets/audio/hurt.wav' },
  { key: 'sfx_win', path: 'assets/audio/win.wav' },
  { key: 'sfx_gameover', path: 'assets/audio/gameover.wav' },
  { key: 'sfx_click', path: 'assets/audio/click.wav' },
  { key: 'bgm_city', path: 'assets/audio/bgm_city.wav' },
] as const;
`;

writeFileSync(resolve(ROOT, 'src/game/config/assetManifest.ts'), manifestSrc);

console.log(`Generated ${manifestEntries.length} primary PNG assets, 2 bitmap fonts, ${audioFiles.length} WAV audio files, and src/game/config/assetManifest.ts.`);
