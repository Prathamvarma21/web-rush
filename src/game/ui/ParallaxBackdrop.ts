import Phaser from 'phaser';
import type { ThemeDef } from '../config/themes';

interface CloudSprite {
  img: Phaser.GameObjects.Image;
  speed: number;
}

export class ParallaxBackdrop {
  private readonly scene: Phaser.Scene;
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
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    // Layer 1: Sky (scrollFactor = 0, stretches seamlessly to any viewport height)
    this.sky = scene.add
      .tileSprite(0, 0, w, h, 'bg_sky')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-40)
      .setTint(theme.skyTint);
    this.sky.tileScaleX = 0.5;
    this.sky.tileScaleY = h / 1024;

    if (theme.stars) {
      this.starsGfx = scene.add.graphics().setScrollFactor(0).setDepth(-38);
      this.starsGfx.fillStyle(0xffffff, 0.8);
      for (let i = 0; i < 42; i++) {
        const sx = (i * 89 + 17) % w;
        const sy = (i * 53 + 11) % Math.max(240, h * 0.55);
        this.starsGfx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
      }
    }

    const cloudCount = highQuality ? 5 : 3;
    for (let i = 0; i < cloudCount; i++) {
      const img = scene.add
        .image(i * 95 + 20, 68 + (i % 3) * 46, `cloud_${i % 5}`)
        .setScrollFactor(0.06, 0)
        .setScale(0.5)
        .setTint(theme.cloudTint)
        .setAlpha(0.92)
        .setDepth(-35);
      this.clouds.push({ img, speed: 5 + (i % 3) * 3 });
    }

    const farH = Math.round(h * 0.68);
    const midH = Math.round(h * 0.64);
    const nearH = Math.round(h * 0.6);

    // Layer 2: Distant skyline (anchored to bottom of screen)
    this.far = scene.add
      .tileSprite(0, h - farH, w, farH, 'bg_skyline_far')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-30)
      .setTint(theme.farTint);
    this.far.tileScaleX = 0.45;
    this.far.tileScaleY = farH / 1024;

    // Layer 3: Mid-distance skyline
    this.mid = scene.add
      .tileSprite(0, h - midH, w, midH, 'bg_skyline_mid')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-20)
      .setTint(theme.midTint);
    this.mid.tileScaleX = 0.42;
    this.mid.tileScaleY = midH / 1024;

    // Layer 3b: Near-distance skyline
    this.near = scene.add
      .tileSprite(0, h - nearH, w, nearH, 'bg_skyline_near')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-10)
      .setTint(theme.nearTint);
    this.near.tileScaleX = 0.39;
    this.near.tileScaleY = nearH / 1024;

    if (theme.rain && highQuality) {
      this.rainGfx = scene.add.graphics().setScrollFactor(0).setDepth(45);
      for (let i = 0; i < 40; i++) {
        this.rainDrops.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 6 + Math.random() * 6,
          spd: 290 + Math.random() * 140,
        });
      }
    }

    if (theme.lightning && highQuality) {
      this.lightningFlash = scene.add
        .rectangle(0, 0, w, h, 0xe8f4ff, 0)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(44);
    }
  }

  resize(w: number, h: number): void {
    this.sky.setSize(w, h);
    this.sky.tileScaleY = h / 1024;

    const farH = Math.round(h * 0.68);
    const midH = Math.round(h * 0.64);
    const nearH = Math.round(h * 0.6);

    this.far.setPosition(0, h - farH).setSize(w, farH);
    this.far.tileScaleY = farH / 1024;
    this.mid.setPosition(0, h - midH).setSize(w, midH);
    this.mid.tileScaleY = midH / 1024;
    this.near.setPosition(0, h - nearH).setSize(w, nearH);
    this.near.tileScaleY = nearH / 1024;
    this.lightningFlash?.setSize(w, h);
  }

  update(cameraX: number, dtMs: number): void {
    const dt = dtMs / 1000;
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;

    this.far.tilePositionX = (cameraX * 0.1) / this.far.tileScaleX;
    this.mid.tilePositionX = (cameraX * 0.3) / this.mid.tileScaleX;
    this.near.tilePositionX = (cameraX * 0.55) / this.near.tileScaleX;

    for (const c of this.clouds) {
      c.img.x -= c.speed * dt;
      const viewLeft = cameraX * 0.06 - 120;
      if (c.img.x < viewLeft) {
        c.img.x = cameraX * 0.06 + w + 90;
      }
    }

    if (this.rainGfx) {
      this.rainGfx.clear();
      this.rainGfx.lineStyle(1, 0xa8d4f0, 0.48);
      for (const r of this.rainDrops) {
        r.x -= 65 * dt;
        r.y += r.spd * dt;
        if (r.y > h) {
          r.y = -12;
          r.x = Math.random() * (w + 60);
        }
        if (r.x < -10) r.x += w + 20;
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
