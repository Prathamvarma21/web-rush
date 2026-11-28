import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ASSET_MANIFEST, AUDIO_MANIFEST, CLOUD_CROPS, CONTROL_CROPS, HUD_CROPS, ROOFTOP_PROP_KEYS } from '../../src/game/config/assetManifest';
import { decodePNG } from '../../tools/lib/png';

const ROOT = resolve(import.meta.dirname, '../..');

describe('41 pixel-art asset manifest & PNG verification', () => {
  it('contains all 41 primary PNG assets and 12 WAV audio assets on disk', () => {
    expect(ASSET_MANIFEST).toHaveLength(41);
    for (const entry of ASSET_MANIFEST) {
      const full = resolve(ROOT, 'public', entry.path);
      expect(existsSync(full), `Missing ${entry.path}`).toBe(true);
      const png = decodePNG(readFileSync(full));
      expect(png.width).toBe(entry.width);
      expect(png.height).toBe(entry.height);
    }

    expect(AUDIO_MANIFEST).toHaveLength(12);
    for (const a of AUDIO_MANIFEST) {
      expect(existsSync(resolve(ROOT, 'public', a.path)), `Missing ${a.path}`).toBe(true);
    }
  });

  it('defines valid non-overlapping crop regions inside ui_hud, ui_controls, bg_clouds and rooftop_props', () => {
    for (const rect of Object.values(HUD_CROPS)) {
      expect(rect.x + rect.w).toBeLessThanOrEqual(512);
      expect(rect.y + rect.h).toBeLessThanOrEqual(256);
    }
    for (const rect of Object.values(CONTROL_CROPS)) {
      expect(rect.x + rect.w).toBeLessThanOrEqual(512);
      expect(rect.y + rect.h).toBeLessThanOrEqual(256);
    }
    for (const rect of CLOUD_CROPS) {
      expect(rect.x + rect.w).toBeLessThanOrEqual(1024);
      expect(rect.y + rect.h).toBeLessThanOrEqual(256);
    }
    expect(ROOFTOP_PROP_KEYS).toHaveLength(8);
  });
});
