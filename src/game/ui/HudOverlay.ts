import Phaser from 'phaser';
import { getSafeInsets } from '../config/viewport';
import { getHeroDef } from '../config/heroRegistry';
import { heroSheetTextureKey } from '../systems/HeroAssetLoader';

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
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly healthFill: Phaser.GameObjects.Image;
  private readonly livesText: Phaser.GameObjects.BitmapText;
  private readonly coinsText: Phaser.GameObjects.BitmapText;
  private readonly scoreText: Phaser.GameObjects.BitmapText;
  private readonly distText: Phaser.GameObjects.BitmapText;
  private readonly comboText: Phaser.GameObjects.BitmapText;
  private readonly timerText: Phaser.GameObjects.BitmapText;
  private readonly energyBar: Phaser.GameObjects.Rectangle;
  private readonly pauseBtn: Phaser.GameObjects.Image;
  private readonly coinIcon: Phaser.GameObjects.Image;
  private readonly fillFullWidth: number;
  private readonly onPause: () => void;

  constructor(scene: Phaser.Scene, onPause: () => void, heroId = 'crimson') {
    this.scene = scene;
    this.onPause = onPause;
    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(95);

    const safeTop = getSafeInsets(scene).top;
    const w = scene.scale.width;

    if (heroId === 'crimson') {
      const portrait = scene.add.image(28, 28 + safeTop, 'hud_portrait').setScale(0.62).setScrollFactor(0);
      this.container.add(portrait);
    } else {
      const def = getHeroDef(heroId);
      const frameBg = scene.add
        .rectangle(28, 28 + safeTop, 38, 38, 0x171e32, 0.96)
        .setStrokeStyle(2, def.rarityColor)
        .setScrollFactor(0);
      const texKey = heroSheetTextureKey(heroId, 'idle');
      const portraitHero = scene.textures.exists(texKey)
        ? scene.add.image(28, 29 + safeTop, texKey, 0).setDisplaySize(34, 34).setScrollFactor(0)
        : scene.add.image(28, 28 + safeTop, `ui_icon_${heroId}`).setDisplaySize(32, 32).setScrollFactor(0);
      this.container.add([frameBg, portraitHero]);
    }
    const healthBg = scene.add.image(54, 17 + safeTop, 'hud_healthBg').setOrigin(0, 0.5).setScale(0.62).setScrollFactor(0);
    this.healthFill = scene.add.image(54, 17 + safeTop, 'hud_healthFill').setOrigin(0, 0.5).setScale(0.62).setScrollFactor(0);
    this.fillFullWidth = this.healthFill.width;
    const healthFrame = scene.add.image(52, 17 + safeTop, 'hud_healthFrame').setOrigin(0, 0.5).setScale(0.62).setScrollFactor(0);

    const lifeKey = heroId !== 'crimson' && scene.textures.exists(`ui_icon_${heroId}`) ? `ui_icon_${heroId}` : 'hud_lifeIcon';
    const lifeIcon = scene.add.image(62, 39 + safeTop, lifeKey).setDisplaySize(14, 14).setScrollFactor(0);
    this.livesText = scene.add.bitmapText(76, 33 + safeTop, 'font', 'x3').setScale(1.1).setScrollFactor(0);

    const webIcon = scene.add.image(116, 39 + safeTop, 'hud_webEnergy').setScale(0.45).setScrollFactor(0);
    const energyTrack = scene.add.rectangle(128, 39 + safeTop, 44, 6, 0x121828).setOrigin(0, 0.5).setScrollFactor(0);
    this.energyBar = scene.add.rectangle(129, 39 + safeTop, 42, 4, 0x3ae8ff).setOrigin(0, 0.5).setScrollFactor(0);

    this.comboText = scene.add
      .bitmapText(12, 56 + safeTop, 'font_big', '')
      .setScale(0.75)
      .setScrollFactor(0)
      .setVisible(false);

    const pauseBtn = scene.add
      .image(w - 22, 24 + safeTop, 'hud_pauseIcon')
      .setScale(0.95)
      .setScrollFactor(0)
      .setInteractive(
        new Phaser.Geom.Rectangle(-10, -10, 52, 52),
        Phaser.Geom.Rectangle.Contains,
      );
    if (pauseBtn.input) pauseBtn.input.cursor = 'pointer';
    pauseBtn.on('pointerdown', this.onPause);
    this.pauseBtn = pauseBtn;

    const coinIcon = scene.add.image(w - 118, 20 + safeTop, 'hud_coinIcon').setScale(0.55).setScrollFactor(0);
    this.coinIcon = coinIcon;
    this.coinsText = scene.add.bitmapText(w - 106, 14 + safeTop, 'font', '0').setOrigin(0, 0).setScrollFactor(0);

    this.scoreText = scene.add.bitmapText(w - 44, 14 + safeTop, 'font', '0').setOrigin(1, 0).setScrollFactor(0);
    this.distText = scene.add.bitmapText(w - 44, 29 + safeTop, 'font', '0M').setOrigin(1, 0).setScrollFactor(0);
    this.timerText = scene.add.bitmapText(w - 44, 44 + safeTop, 'font', '').setOrigin(1, 0).setScrollFactor(0);

    this.container.add([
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

  refreshLayout(): void {
    const safeTop = getSafeInsets(this.scene).top;
    const w = this.scene.scale.width;
    this.pauseBtn.setPosition(w - 22, 24 + safeTop);
    this.coinIcon.setPosition(w - 118, 20 + safeTop);
    this.coinsText.setPosition(w - 106, 14 + safeTop);
    this.scoreText.setPosition(w - 44, 14 + safeTop);
    this.distText.setPosition(w - 44, 29 + safeTop);
    this.timerText.setPosition(w - 44, 44 + safeTop);
  }

  getPauseTriggerY(): number {
    return 84 + getSafeInsets(this.scene).top;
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
