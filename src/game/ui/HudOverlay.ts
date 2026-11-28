import Phaser from 'phaser';
import { GAME_W } from '../config/gameConfig';

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  lives: number;
  webEnergy: number;
  coins: number;
  score: number;
  distanceMeters: number;
  combo: number;
  modeLabel?: string;
  timerText?: string;
}

export class HudOverlay {
  private readonly container: Phaser.GameObjects.Container;
  private readonly healthFill: Phaser.GameObjects.Image;
  private readonly livesText: Phaser.GameObjects.BitmapText;
  private readonly coinsText: Phaser.GameObjects.BitmapText;
  private readonly scoreText: Phaser.GameObjects.BitmapText;
  private readonly distText: Phaser.GameObjects.BitmapText;
  private readonly comboText: Phaser.GameObjects.BitmapText;
  private readonly timerText: Phaser.GameObjects.BitmapText;
  private readonly energyBar: Phaser.GameObjects.Rectangle;
  private readonly fillFullWidth: number;

  constructor(scene: Phaser.Scene, onPause: () => void) {
    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(95);

    // Top-left: Hero Portrait + Health Bar + Remaining Lives + Web Energy
    const portrait = scene.add.image(28, 28, 'hud_portrait').setScale(0.62).setScrollFactor(0);
    const healthBg = scene.add.image(54, 17, 'hud_healthBg').setOrigin(0, 0.5).setScale(0.62).setScrollFactor(0);
    this.healthFill = scene.add.image(54, 17, 'hud_healthFill').setOrigin(0, 0.5).setScale(0.62).setScrollFactor(0);
    this.fillFullWidth = this.healthFill.width;
    const healthFrame = scene.add.image(52, 17, 'hud_healthFrame').setOrigin(0, 0.5).setScale(0.62).setScrollFactor(0);

    const lifeIcon = scene.add.image(62, 39, 'hud_lifeIcon').setScale(0.55).setScrollFactor(0);
    this.livesText = scene.add.bitmapText(76, 33, 'font', 'x3').setScale(1.1).setScrollFactor(0);

    const webIcon = scene.add.image(116, 39, 'hud_webEnergy').setScale(0.45).setScrollFactor(0);
    const energyTrack = scene.add.rectangle(128, 39, 44, 6, 0x121828).setOrigin(0, 0.5).setScrollFactor(0);
    this.energyBar = scene.add.rectangle(129, 39, 42, 4, 0x3ae8ff).setOrigin(0, 0.5).setScrollFactor(0);

    this.comboText = scene.add
      .bitmapText(12, 56, 'font_big', '')
      .setScale(0.75)
      .setScrollFactor(0)
      .setVisible(false);

    // Top-right: Coins + Score + Distance + Timer/Target + Pause (with scrollFactor=0 for accurate hitTest!)
    const pauseBtn = scene.add
      .image(GAME_W - 22, 24, 'hud_pauseIcon')
      .setScale(0.95)
      .setScrollFactor(0)
      .setInteractive(
        new Phaser.Geom.Rectangle(-10, -10, 52, 52),
        Phaser.Geom.Rectangle.Contains,
      );
    if (pauseBtn.input) pauseBtn.input.cursor = 'pointer';
    pauseBtn.on('pointerdown', onPause);

    const coinIcon = scene.add.image(GAME_W - 118, 20, 'hud_coinIcon').setScale(0.55).setScrollFactor(0);
    this.coinsText = scene.add.bitmapText(GAME_W - 106, 14, 'font', '0').setOrigin(0, 0).setScrollFactor(0);

    this.scoreText = scene.add.bitmapText(GAME_W - 44, 14, 'font', '0').setOrigin(1, 0).setScrollFactor(0);
    this.distText = scene.add.bitmapText(GAME_W - 44, 29, 'font', '0M').setOrigin(1, 0).setScrollFactor(0);
    this.timerText = scene.add.bitmapText(GAME_W - 44, 44, 'font', '').setOrigin(1, 0).setScrollFactor(0);

    this.container.add([
      portrait,
      healthBg,
      this.healthFill,
      healthFrame,
      lifeIcon,
      this.livesText,
      webIcon,
      energyTrack,
      this.energyBar,
      this.comboText,
      pauseBtn,
      coinIcon,
      this.coinsText,
      this.scoreText,
      this.distText,
      this.timerText,
    ]);
  }

  update(snap: HudSnapshot): void {
    const ratio = Math.max(0, Math.min(1, snap.health / Math.max(1, snap.maxHealth)));
    this.healthFill.setCrop(0, 0, Math.round(this.fillFullWidth * ratio), this.healthFill.height);
    this.livesText.setText(`x${snap.lives}`);
    this.coinsText.setText(`${snap.coins}`);
    this.scoreText.setText(`${Math.floor(snap.score)}`);
    this.distText.setText(`${Math.floor(snap.distanceMeters)}M`);
    this.energyBar.width = Math.max(0, Math.round((snap.webEnergy / 100) * 42));

    if (snap.combo >= 2) {
      this.comboText.setVisible(true).setText(`x${snap.combo} SWING`);
    } else {
      this.comboText.setVisible(false);
    }

    if (snap.timerText) {
      this.timerText.setVisible(true).setText(snap.timerText);
    } else if (snap.modeLabel) {
      this.timerText.setVisible(true).setText(snap.modeLabel);
    } else {
      this.timerText.setVisible(false);
    }
  }

  destroy(): void {
    this.container.destroy(true);
  }
}
