import Phaser from 'phaser';
import { EFFECT_TEXTURES, HEROES, HERO_SHEET_SPECS, getHeroDef } from '../config/heroRegistry';

export function heroSheetTextureKey(heroId: string, action: string): string {
  return `mhero_${heroId}_${action}`;
}

export function heroAnimName(heroId: string, action: string): string {
  return `mhero_${heroId}_${action}_anim`;
}

export function preloadMultiverseUiAndEffects(scene: Phaser.Scene): void {
  for (const hero of HEROES) {
    const iconKey = `ui_icon_${hero.id}`;
    if (!scene.textures.exists(iconKey)) {
      scene.load.image(iconKey, `assets/ui/multiverse/icon_${hero.id}.png`);
    }
  }
  for (const fx of EFFECT_TEXTURES) {
    if (!scene.textures.exists(fx)) {
      if (fx === 'fx_cursed_flash' || fx === 'fx_shockwave' || fx === 'fx_shield_bubble') {
        scene.load.spritesheet(fx, `assets/ui/multiverse/${fx}.png`, { frameWidth: 48, frameHeight: 48 });
      } else {
        scene.load.image(fx, `assets/ui/multiverse/${fx}.png`);
      }
    }
  }
}

export function preloadHeroAssets(scene: Phaser.Scene, heroId: string): void {
  if (heroId === 'crimson') return;
  const def = getHeroDef(heroId);
  const dirs = heroId === 'goku' ? ['goku', 'goku_ssj'] : [heroId];
  for (const dir of dirs) {
    for (const spec of HERO_SHEET_SPECS) {
      const key = heroSheetTextureKey(dir, spec.action);
      if (scene.textures.exists(key)) continue;
      scene.load.spritesheet(key, `assets/heroes/${dir}/${spec.file}`, {
        frameWidth: def.frameW,
        frameHeight: def.frameH,
      });
    }
  }
}

export function preloadAllMultiverseHeroes(scene: Phaser.Scene): void {
  for (const h of HEROES) {
    if (h.id !== 'crimson') preloadHeroAssets(scene, h.id);
  }
}

export function ensureHeroAnimations(scene: Phaser.Scene, heroId: string): void {
  for (const fx of EFFECT_TEXTURES) {
    if (scene.textures.exists(fx)) {
      scene.textures.get(fx).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
  const dirs = heroId === 'goku' ? ['goku', 'goku_ssj'] : [heroId];
  for (const dir of dirs) {
    for (const spec of HERO_SHEET_SPECS) {
      const texKey = heroSheetTextureKey(dir, spec.action);
      const animKey = heroAnimName(dir, spec.action);
      if (scene.textures.exists(texKey)) {
        scene.textures.get(texKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
        if (!scene.anims.exists(animKey)) {
          scene.anims.create({
            key: animKey,
            frames: scene.anims.generateFrameNumbers(texKey, { start: 0, end: spec.frames - 1 }),
            frameRate: spec.frameRate,
            repeat: spec.repeat,
          });
        }
      }
    }
  }
}
