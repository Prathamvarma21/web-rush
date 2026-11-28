import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config/gameConfig';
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

    const bg = this.add.image(GAME_W / 2, GAME_H / 2, 'menu_main_bg');
    bg.setDisplaySize(GAME_W, GAME_H);

    const logo = this.add.image(GAME_W / 2, 86, 'logo_web_rush').setScale(0.29);
    this.tweens.add({
      targets: logo,
      y: 90,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    const save = loadSave();
    const coinBadge = this.add.image(GAME_W - 76, 22, 'hud_coinIcon').setScale(0.6);
    const coinTxt = this.add.bitmapText(GAME_W - 60, 15, 'font', `${save.coins}`).setScale(1.15);
    void coinBadge;
    void coinTxt;

    const startY = 178;
    const gapY = 44;

    createPixelButton(
      this,
      GAME_W / 2,
      startY,
      'PLAY NOW',
      () => this.scene.start('GameScene', { mode: 'endless' }),
      { scaleX: 1.15, scaleY: 0.85, fontScale: 1.35, tint: 0xffd27a },
    );
    createPixelButton(
      this,
      GAME_W / 2,
      startY + gapY,
      'STORY MODE',
      () => this.scene.start('LevelSelectScene', { tab: 'story' }),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.2 },
    );
    createPixelButton(
      this,
      GAME_W / 2,
      startY + gapY * 2,
      'ENDLESS CITY',
      () => this.scene.start('GameScene', { mode: 'endless' }),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.2 },
    );
    createPixelButton(
      this,
      GAME_W / 2,
      startY + gapY * 3,
      'TIME ATTACK',
      () => this.scene.start('LevelSelectScene', { tab: 'timeattack' }),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.2 },
    );
    createPixelButton(
      this,
      GAME_W / 2,
      startY + gapY * 4,
      'CHARACTER SKINS',
      () => this.scene.start('SkinsScene'),
      { scaleX: 1.08, scaleY: 0.8, fontScale: 1.15 },
    );
    createPixelButton(
      this,
      GAME_W / 2 - 64,
      startY + gapY * 5,
      'SCORES',
      () => this.scene.start('HighScoresScene'),
      { scaleX: 0.64, scaleY: 0.8, fontScale: 1.05 },
    );
    createPixelButton(
      this,
      GAME_W / 2 + 64,
      startY + gapY * 5,
      'SETTINGS',
      () => this.scene.start('SettingsScene'),
      { scaleX: 0.64, scaleY: 0.8, fontScale: 1.05 },
    );
  }
}
