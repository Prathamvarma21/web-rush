import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config/gameConfig';
import type { ThemeDef } from '../config/themes';

interface CloudSprite {
  img: Phaser.GameObjects.Image;
  speed: number;
}

export class ParallaxBackdrop {
  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly far: Phaser.GameObjects.TileSprite;
  private readonly mid: Phaser.GameObjects.TileSprite;
  private readonly near: Phaser.GameObjects.TileSprite;
  private readonly clouds: CloudSprite[] = [];
  private readonly starsGfx: Phaser.GameObjects.Graphics | null = null;
  private readonly rainGfx: Phaser.GameObjects.Graphics | null = null;
  private readonly lightningFlash: Phaser.GameObjects.Rectangle | null = null;
  private rainDrops: Array<{ x: number; y: number; len: number; spd: number }> = [];
  private lightningCooldown = 4.2;

  constructor(scene: Phaser.Scene, theme: ThemeDef, highQuality = true) {

    // Layer 1: Sky (scrollFactor = 0)
    this.sky = scene.add
      .tileSprite(0, 0, GAME_W, GAME_H, 'bg_sky')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-40)
      .setTint(theme.skyTint);
    this.sky.tileScaleX = 0.5;
    this.sky.tileScaleY = 0.625;

    // Optional night stars
    if (theme.stars) {
      this.starsGfx = scene.add.graphics().setScrollFactor(0).setDepth(-38);
      this.starsGfx.fillStyle(0xffffff, 0.8);
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 89 + 17) % GAME_W);
        const sy = ((i * 53 + 11) % 340);
        this.starsGfx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
      }
    }

    // Individual pixel clouds (scrollFactor = 0.06)
    const cloudCount = highQuality ? 5 : 3;
    for (let i = 0; i < cloudCount; i++) {
      const img = scene.add
        .image(i * 95 + 20, 62 + (i % 3) * 42, `cloud_${i % 5}`)
        .setScrollFactor(0.06, 0)
        .setScale(0.5)
        .setTint(theme.cloudTint)
        .setAlpha(0.92)
        .setDepth(-35);
      this.clouds.push({ img, speed: 5 + (i % 3) * 3 });
    }

    // Layer 2: Distant skyline (scrollFactor ~0.10)
    this.far = scene.add
      .tileSprite(0, GAME_H - 440, GAME_W, 440, 'bg_skyline_far')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-30)
      .setTint(theme.farTint);
    this.far.tileScaleX = 0.45;
    this.far.tileScaleY = 0.43;

    // Layer 3: Mid-distance skyline (scrollFactor ~0.30)
    this.mid = scene.add
      .tileSprite(0, GAME_H - 410, GAME_W, 410, 'bg_skyline_mid')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-20)
      .setTint(theme.midTint);
    this.mid.tileScaleX = 0.42;
    this.mid.tileScaleY = 0.40;

    // Layer 3b: Near-distance skyline (scrollFactor ~0.55)
    this.near = scene.add
      .tileSprite(0, GAME_H - 380, GAME_W, 380, 'bg_skyline_near')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-10)
      .setTint(theme.nearTint);
    this.near.tileScaleX = 0.39;
    this.near.tileScaleY = 0.37;

    if (theme.rain && highQuality) {
      this.rainGfx = scene.add.graphics().setScrollFactor(0).setDepth(45);
      for (let i = 0; i < 40; i++) {
        this.rainDrops.push({
          x: Math.random() * GAME_W,
          y: Math.random() * GAME_H,
          len: 6 + Math.random() * 6,
          spd: 290 + Math.random() * 140,
        });
      }
    }

    if (theme.lightning && highQuality) {
      this.lightningFlash = scene.add
        .rectangle(0, 0, GAME_W, GAME_H, 0xe8f4ff, 0)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(44);
    }
  }

  update(cameraX: number, dtMs: number): void {
    const dt = dtMs / 1000;
    // Scroll factors: 0 (sky), 0.10 (far), 0.30 (mid), 0.55 (near)
    this.far.tilePositionX = (cameraX * 0.1) / this.far.tileScaleX;
    this.mid.tilePositionX = (cameraX * 0.3) / this.mid.tileScaleX;
    this.near.tilePositionX = (cameraX * 0.55) / this.near.tileScaleX;

    for (const c of this.clouds) {
      c.img.x -= c.speed * dt;
      const viewLeft = cameraX * 0.06 - 120;
      if (c.img.x < viewLeft) {
        c.img.x = cameraX * 0.06 + GAME_W + 90;
      }
    }

    if (this.rainGfx) {
      this.rainGfx.clear();
      this.rainGfx.lineStyle(1, 0xa8d4f0, 0.48);
      for (const r of this.rainDrops) {
        r.x -= 65 * dt;
        r.y += r.spd * dt;
        if (r.y > GAME_H) {
          r.y = -12;
          r.x = Math.random() * (GAME_W + 60);
        }
        if (r.x < -10) r.x += GAME_W + 20;
        this.rainGfx.lineBetween(Math.round(r.x), Math.round(r.y), Math.round(r.x - 2), Math.round(r.y + r.len));
      }
    }

    if (this.lightningFlash) {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningCooldown = 4.5 + Math.random() * 5.5;
        this.lightningFlash.setAlpha(0.32);
      } else if (this.lightningFlash.alpha > 0) {
        this.lightningFlash.setAlpha(Math.max(0, this.lightningFlash.alpha - dt * 1.4));
      }
    }
  }

  destroy(): void {
    this.sky.destroy();
    this.far.destroy();
    this.mid.destroy();
    this.near.destroy();
    for (const c of this.clouds) c.img.destroy();
    this.starsGfx?.destroy();
    this.rainGfx?.destroy();
    this.lightningFlash?.destroy();
  }
}
