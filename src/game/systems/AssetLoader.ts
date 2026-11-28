import Phaser from 'phaser';
import {
  ASSET_MANIFEST,
  AUDIO_MANIFEST,
  CLOUD_CROPS,
  CONTROL_CROPS,
  HUD_CROPS,
  ROOFTOP_PROP_KEYS,
  type CropRect,
} from '../config/assetManifest';
import { HERO_ANIMS, HERO_FRAME_H, HERO_FRAME_W, HERO_SHEETS } from '../animations/heroFrames';
import { DEFAULT_SKIN, getSkin, type SkinPalette } from '../config/skins';

function setNearest(tex: Phaser.Textures.Texture | null | undefined): void {
  if (!tex) return;
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function sliceRectTexture(
  scene: Phaser.Scene,
  srcKey: string,
  destKey: string,
  rect: CropRect,
): void {
  if (scene.textures.exists(destKey)) return;
  const srcTex = scene.textures.get(srcKey);
  const srcImg = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const canvasTex = scene.textures.createCanvas(destKey, rect.w, rect.h);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, rect.w, rect.h);
  ctx.drawImage(srcImg, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
  canvasTex.refresh();
  setNearest(canvasTex);
}

function rgbInt(hexStr: string): number {
  const clean = hexStr.replace('#', '');
  return parseInt(clean, 16) & 0xffffff;
}

function buildPaletteMap(src: SkinPalette, dst: SkinPalette): Map<number, [number, number, number]> {
  const pairs: Array<[string, string]> = [
    [src.outline, dst.outline],
    [src.suit, dst.suit],
    [src.suitShade, dst.suitShade],
    [src.suitLight, dst.suitLight],
    [src.legs, dst.legs],
    [src.legsShade, dst.legsShade],
    [src.boots, dst.boots],
    [src.bootsShade, dst.bootsShade],
    [src.eyes, dst.eyes],
    [src.eyeLight, dst.eyeLight],
    [src.emblem, dst.emblem],
  ];
  const map = new Map<number, [number, number, number]>();
  for (const [from, to] of pairs) {
    const t = rgbInt(to);
    map.set(rgbInt(from), [(t >> 16) & 0xff, (t >> 8) & 0xff, t & 0xff]);
  }
  return map;
}

export function heroSheetKey(baseSheetKey: string, skinId: string): string {
  return skinId === DEFAULT_SKIN ? baseSheetKey : `${baseSheetKey}__${skinId}`;
}

export function heroAnimKey(animKey: string, skinId: string): string {
  return `${animKey}__${skinId}`;
}

/**
 * Generates palette-remapped spritesheet textures + animations for any unlockable skin
 * using the loaded base 64x64 sprite sheets (no extra network/disk images needed).
 */
export function ensureSkinHeroAssets(scene: Phaser.Scene, skinId: string): void {
  const basePal = getSkin(DEFAULT_SKIN).palette;
  const targetPal = getSkin(skinId).palette;
  const map = skinId === DEFAULT_SKIN ? null : buildPaletteMap(basePal, targetPal);

  for (const sheet of HERO_SHEETS) {
    const outKey = heroSheetKey(sheet.key, skinId);
    if (!scene.textures.exists(outKey) && map) {
      const srcTex = scene.textures.get(sheet.key);
      const srcImg = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      const canvasTex = scene.textures.createCanvas(outKey, sheet.width, sheet.height);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(srcImg, 0, 0);
        const imgData = ctx.getImageData(0, 0, sheet.width, sheet.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const key = ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) & 0xffffff;
          const rep = map.get(key);
          if (rep) {
            d[i] = rep[0];
            d[i + 1] = rep[1];
            d[i + 2] = rep[2];
          }
        }
        ctx.putImageData(imgData, 0, 0);
        canvasTex.refresh();
        for (let f = 0; f < sheet.frames; f++) {
          canvasTex.add(f, 0, f * HERO_FRAME_W, 0, HERO_FRAME_W, HERO_FRAME_H);
        }
        setNearest(canvasTex);
      }
    }
  }

  for (const anim of HERO_ANIMS) {
    const aKey = heroAnimKey(anim.key, skinId);
    if (scene.anims.exists(aKey)) continue;
    const texKey = heroSheetKey(anim.sheetKey, skinId);
    scene.anims.create({
      key: aKey,
      frames: scene.anims.generateFrameNumbers(texKey, { start: anim.start, end: anim.end }),
      frameRate: anim.frameRate,
      repeat: anim.repeat,
    });
  }
}

export function preloadAllGameAssets(scene: Phaser.Scene): void {
  for (const entry of ASSET_MANIFEST) {
    if (entry.frameWidth && entry.frameHeight) {
      scene.load.spritesheet(entry.key, entry.path, {
        frameWidth: entry.frameWidth,
        frameHeight: entry.frameHeight,
      });
    } else {
      scene.load.image(entry.key, entry.path);
    }
  }

  scene.load.bitmapFont('font', 'assets/ui/font.png', 'assets/ui/font.xml');
  scene.load.bitmapFont('font_big', 'assets/ui/font_big.png', 'assets/ui/font_big.xml');

  for (const a of AUDIO_MANIFEST) {
    scene.load.audio(a.key, a.path);
  }
}

export function buildDerivedTexturesAndAnims(scene: Phaser.Scene): void {
  // Enforce nearest-neighbour filtering across all loaded textures
  for (const entry of ASSET_MANIFEST) {
    setNearest(scene.textures.get(entry.key));
  }
  setNearest(scene.textures.get('font'));
  setNearest(scene.textures.get('font_big'));

  // Slice individual rooftop prop textures (128x128 each)
  ROOFTOP_PROP_KEYS.forEach((propKey, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    sliceRectTexture(scene, 'rooftop_props', propKey, {
      x: col * 128,
      y: row * 128,
      w: 128,
      h: 128,
    });
  });

  // Slice individual cloud textures
  for (const c of CLOUD_CROPS) {
    sliceRectTexture(scene, 'bg_clouds', c.key, c);
  }

  // Slice HUD textures
  for (const [k, rect] of Object.entries(HUD_CROPS)) {
    sliceRectTexture(scene, 'ui_hud', `hud_${k}`, rect);
  }

  // Slice control / button textures
  for (const [k, rect] of Object.entries(CONTROL_CROPS)) {
    sliceRectTexture(scene, 'ui_controls', `ctrl_${k}`, rect);
  }

  // Default hero animations
  ensureSkinHeroAssets(scene, DEFAULT_SKIN);

  // Enemy animations
  const makeSimpleAnim = (key: string, tex: string, start: number, end: number, frameRate: number, repeat: number) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(tex, { start, end }),
      frameRate,
      repeat,
    });
  };

  makeSimpleAnim('enemy_drone_fly', 'enemy_drone', 0, 5, 14, -1);
  makeSimpleAnim('enemy_robot_walk', 'enemy_robot', 0, 5, 10, -1);
  makeSimpleAnim('enemy_winged_flap', 'enemy_winged', 0, 5, 12, -1);

  // Collectibles animations (8x4 grid of 32x32)
  makeSimpleAnim('collect_coin', 'collectibles', 0, 7, 12, -1);
  makeSimpleAnim('collect_energy', 'collectibles', 8, 15, 10, -1);
  makeSimpleAnim('collect_heart', 'collectibles', 16, 23, 8, -1);
  makeSimpleAnim('collect_star', 'collectibles', 24, 31, 10, -1);

  // Movement VFX (8x4 grid of 32x32)
  makeSimpleAnim('fx_run_dust', 'vfx_movement', 0, 7, 20, 0);
  makeSimpleAnim('fx_land_dust', 'vfx_movement', 8, 15, 22, 0);
  makeSimpleAnim('fx_wind', 'vfx_movement', 16, 23, 20, 0);
  makeSimpleAnim('fx_web_hit', 'vfx_movement', 24, 31, 24, 0);

  // Arcade VFX (8x4 grid of 32x32)
  makeSimpleAnim('fx_coin_spark', 'vfx_arcade', 0, 7, 22, 0);
  makeSimpleAnim('fx_impact', 'vfx_arcade', 8, 15, 24, 0);
  makeSimpleAnim('fx_damage', 'vfx_arcade', 16, 23, 20, 0);
  makeSimpleAnim('fx_checkpoint', 'vfx_arcade', 24, 31, 18, 0);
}
