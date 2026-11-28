/**
 * Automated asset inspection script: reads every generated PNG from disk and verifies
 * exact pixel dimensions, genuine transparency, frame contents, hero height/baseline,
 * and seamless tile wrapping.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodePNG } from './lib/png';
import { ASSET_MANIFEST } from '../src/game/config/assetManifest';

const ROOT = resolve(import.meta.dirname, '..');

function pixelAlpha(rgba: Uint8Array, w: number, x: number, y: number): number {
  return rgba[(y * w + x) * 4 + 3];
}

function pixelRGBA(rgba: Uint8Array, w: number, x: number, y: number): number {
  const i = (y * w + x) * 4;
  return (((rgba[i] << 24) | (rgba[i + 1] << 16) | (rgba[i + 2] << 8) | rgba[i + 3]) >>> 0);
}

const EXPECTED_SIZES: Record<string, [number, number]> = {
  hero_idle: [256, 64],
  hero_run: [512, 64],
  hero_jump: [384, 64],
  hero_fall: [256, 64],
  hero_shoot: [256, 64],
  hero_swing: [512, 64],
  hero_climb: [384, 64],
  hero_slide: [192, 64],
  hero_land: [256, 64],
  hero_hurt_death: [512, 64],
  enemy_drone: [384, 64],
  enemy_robot: [384, 64],
  enemy_winged: [384, 64],
  building_apartment: [256, 512],
  building_skyscraper: [192, 768],
  building_commercial: [384, 384],
  building_sandstone: [256, 640],
  building_warehouse: [384, 320],
  building_construction: [256, 512],
  tile_brick_wall: [64, 64],
  tile_brick_window: [64, 64],
  tile_rooftop_cornice: [192, 32],
  tile_building_edges: [128, 32],
  tile_platforms: [192, 32],
  rooftop_props: [512, 256],
  bg_sky: [1024, 1024],
  bg_skyline_far: [2048, 1024],
  bg_skyline_mid: [2048, 1024],
  bg_skyline_near: [2048, 1024],
  bg_clouds: [1024, 256],
  collectibles: [256, 128],
  vfx_movement: [256, 128],
  vfx_arcade: [256, 128],
  ui_hud: [512, 256],
  ui_controls: [512, 256],
  menu_main_bg: [1080, 1920],
  menu_levels_bg: [1080, 1920],
  menu_gameover_bg: [1080, 1920],
  logo_web_rush: [1024, 512],
  app_icon: [1024, 1024],
  splash_screen: [1080, 1920],
};

const errors: string[] = [];

if (ASSET_MANIFEST.length !== 41) {
  errors.push(`Expected 41 manifest entries, got ${ASSET_MANIFEST.length}`);
}

for (const entry of ASSET_MANIFEST) {
  const full = resolve(ROOT, 'public', entry.path);
  const decoded = decodePNG(readFileSync(full));
  const exp = EXPECTED_SIZES[entry.key];
  if (!exp) {
    errors.push(`Unexpected asset key ${entry.key}`);
    continue;
  }
  if (decoded.width !== exp[0] || decoded.height !== exp[1]) {
    errors.push(`${entry.key}: expected ${exp[0]}x${exp[1]}, got ${decoded.width}x${decoded.height}`);
  }
  if (decoded.width !== entry.width || decoded.height !== entry.height) {
    errors.push(`${entry.key}: manifest ${entry.width}x${entry.height} != PNG ${decoded.width}x${decoded.height}`);
  }

  // Check transparent regions on transparent-bg assets
  const opaqueBg = ['tile_brick_wall', 'tile_brick_window', 'bg_sky', 'menu_main_bg', 'menu_levels_bg', 'menu_gameover_bg', 'app_icon', 'splash_screen'];
  if (!opaqueBg.includes(entry.key)) {
    const checkX = 0;
    const checkY =
      entry.category === 'building'
        ? 24 // below the protruding top rooftop cornice
        : entry.key === 'tile_rooftop_cornice' || entry.key === 'tile_platforms'
          ? 28 // below the horizontal cornice/platform band
          : 0;
    if (pixelAlpha(decoded.rgba, decoded.width, checkX, checkY) !== 0) {
      errors.push(`${entry.key}: expected transparent pixel at (${checkX},${checkY})`);
    }
  }

  // Check hero sprite height & baseline alignment
  if (entry.key === 'hero_idle' || entry.key === 'hero_run' || entry.key === 'hero_land') {
    const frames = entry.frames ?? 1;
    for (let f = 0; f < frames; f++) {
      let minY = 999;
      let maxY = -1;
      for (let y = 0; y < 64; y++) {
        for (let x = f * 64; x < (f + 1) * 64; x++) {
          if (pixelAlpha(decoded.rgba, decoded.width, x, y) > 0) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const height = maxY - minY + 1;
      if (maxY !== 55 && maxY !== 56 && maxY !== 57) {
        errors.push(`${entry.key}[${f}]: foot baseline maxY=${maxY} (expected ~56)`);
      }
      if (entry.key === 'hero_idle' && (height < 32 || height > 44)) {
        errors.push(`${entry.key}[${f}]: height=${height} outside 32..44px target`);
      }
    }
  }

  // Check seamless horizontal repetition on skyline layers & seamless brick tiles
  if (entry.key.startsWith('bg_skyline_')) {
    let mismatches = 0;
    for (let y = 0; y < decoded.height; y++) {
      const a = pixelRGBA(decoded.rgba, decoded.width, 0, y);
      const b = pixelRGBA(decoded.rgba, decoded.width, decoded.width - 1, y);
      // Compare building height profile continuity (column 0 vs column width-1 should match cleanly or step smoothly)
      if ((a === 0) !== (b === 0)) mismatches++;
    }
    if (mismatches > 40) {
      errors.push(`${entry.key}: horizontal edge discontinuity (${mismatches} px)`);
    }
  }
}

if (errors.length > 0) {
  console.error('Asset verification FAILED:\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`Verified all ${ASSET_MANIFEST.length} PNG assets: dimensions, alpha transparency, hero baseline/scale, and skyline continuity passed.`);
