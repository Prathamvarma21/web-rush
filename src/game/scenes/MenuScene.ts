import Phaser from 'phaser';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { createPixelButton } from '../ui/MenuHelpers';
import { AudioManager } from '../systems/AudioManager';
import { loadSave } from '../../storage/saveData';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    AudioManager.attach(this);
    setPlatformCallbacks({
      onBackButton: () => false,
    });

    const w = this.scale.width;
    const h = this.scale.height;
    const safe = getSafeInsets(this);
    const extraH = Math.max(0, h - 640);

    placeCoverBackdrop(this, 'menu_main_bg');

    const logoY = 82 + safe.top + Math.round(extraH * 0.16);
    const logo = this.add.image(w / 2, logoY, 'logo_web_rush').setScale(0.29);
    this.tweens.add({
      targets: logo,
      y: logoY + 4,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    const save = loadSave();
    this.add.image(w - 76, 22 + safe.top, 'hud_coinIcon').setScale(0.6);
    this.add.bitmapText(w - 60, 15 + safe.top, 'font', `${save.coins}`).setScale(1.15);

    const startY = 176 + safe.top + Math.round(extraH * 0.28);
    const gapY = Math.min(52, 44 + Math.round(extraH * 0.04));

    if (w > h + 40) {
      // Landscape / Laptop two-column layout so all buttons fit cleanly
      const colL = w / 2 - 115;
      const colR = w / 2 + 115;
      const rowY = Math.max(150, Math.round(h * 0.4));
      const rGap = Math.min(54, Math.max(42, Math.round((h - rowY - 40) / 4)));
      createPixelButton(this, colL, rowY, 'PLAY NOW', () => this.scene.start('GameScene', { mode: 'endless' }), {
        scaleX: 1.05,
        scaleY: 0.8,
        fontScale: 1.25,
        tint: 0xffd27a,
      });
      createPixelButton(this, colR, rowY, 'STORY MODE', () => this.scene.start('LevelSelectScene', { tab: 'story' }), {
        scaleX: 1.05,
        scaleY: 0.8,
        fontScale: 1.15,
      });
      createPixelButton(this, colL, rowY + rGap, 'ENDLESS CITY', () => this.scene.start('GameScene', { mode: 'endless' }), {
        scaleX: 1.05,
        scaleY: 0.8,
        fontScale: 1.15,
      });
      createPixelButton(this, colR, rowY + rGap, 'TIME ATTACK', () => this.scene.start('LevelSelectScene', { tab: 'timeattack' }), {
        scaleX: 1.05,
        scaleY: 0.8,
        fontScale: 1.15,
      });
      createPixelButton(this, colL, rowY + rGap * 2, 'CHARACTER SKINS', () => this.scene.start('SkinsScene'), {
        scaleX: 1.05,
        scaleY: 0.8,
        fontScale: 1.1,
      });
      createPixelButton(this, colR - 56, rowY + rGap * 2, 'SCORES', () => this.scene.start('HighScoresScene'), {
        scaleX: 0.56,
        scaleY: 0.8,
        fontScale: 1.0,
      });
      createPixelButton(this, colR + 56, rowY + rGap * 2, 'SETTINGS', () => this.scene.start('SettingsScene'), {
        scaleX: 0.56,
        scaleY: 0.8,
        fontScale: 1.0,
      });
      return;
    }

    createPixelButton(
      this,
      w / 2,
      startY,
      'PLAY NOW',
      () => this.scene.start('GameScene', { mode: 'endless' }),
      { scaleX: 1.15, scaleY: 0.85, fontScale: 1.35, tint: 0xffd27a },
    );
    createPixelButton(
      this,
      w / 2,
      startY + gapY,
      'STORY MODE',
      () => this.scene.start('LevelSelectScene', { tab: 'story' }),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.2 },
    );
    createPixelButton(
      this,
      w / 2,
      startY + gapY * 2,
      'ENDLESS CITY',
      () => this.scene.start('GameScene', { mode: 'endless' }),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.2 },
    );
    createPixelButton(
      this,
      w / 2,
      startY + gapY * 3,
      'TIME ATTACK',
      () => this.scene.start('LevelSelectScene', { tab: 'timeattack' }),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.2 },
    );
    createPixelButton(
      this,
      w / 2,
      startY + gapY * 4,
      'CHARACTER SKINS',
      () => this.scene.start('SkinsScene'),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.15 },
    );
    createPixelButton(
      this,
      w / 2 - 64,
      startY + gapY * 5,
      'SCORES',
      () => this.scene.start('HighScoresScene'),
      { scaleX: 0.64, scaleY: 0.8, fontScale: 1.05 },
    );
    createPixelButton(
      this,
      w / 2 + 64,
      startY + gapY * 5,
      'SETTINGS',
      () => this.scene.start('SettingsScene'),
      { scaleX: 0.64, scaleY: 0.8, fontScale: 1.05 },
    );
  }
}
