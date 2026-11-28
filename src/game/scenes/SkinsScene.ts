import Phaser from 'phaser';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { SKINS } from '../config/skins';
import { loadSave, writeSave } from '../../storage/saveData';
import { ensureSkinHeroAssets, heroAnimKey, heroSheetKey } from '../systems/AssetLoader';
import { createPixelButton } from '../ui/MenuHelpers';
import { AudioManager } from '../systems/AudioManager';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

export class SkinsScene extends Phaser.Scene {
  private index = 0;
  private previewMode: 'idle' | 'run' | 'swing' = 'idle';
  private previewSprite!: Phaser.GameObjects.Sprite;
  private nameTxt!: Phaser.GameObjects.BitmapText;
  private descTxt!: Phaser.GameObjects.BitmapText;
  private walletTxt!: Phaser.GameObjects.BitmapText;
  private actionContainer!: Phaser.GameObjects.Container;
  private centerY = 300;

  constructor() {
    super('SkinsScene');
  }

  create(): void {
    AudioManager.attach(this);
    setPlatformCallbacks({
      onBackButton: () => {
        this.scene.start('MenuScene');
        return true;
      },
    });

    const save = loadSave();
    this.index = Math.max(0, SKINS.findIndex((s) => s.id === save.selectedSkin));

    const w = this.scale.width;
    const h = this.scale.height;
    const safeTop = getSafeInsets(this).top;
    this.centerY = Math.round(h * 0.45);

    placeCoverBackdrop(this, 'menu_levels_bg');

    const backBtn = this.add.image(28, 30 + safeTop, 'ctrl_btnBack').setScale(0.75).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(w / 2, 28 + safeTop, 'font_big', 'HERO SKINS').setOrigin(0.5).setScale(0.95);

    this.add.image(w - 76, 28 + safeTop, 'hud_coinIcon').setScale(0.6);
    this.walletTxt = this.add.bitmapText(w - 60, 21 + safeTop, 'font', `${save.coins}`).setScale(1.15);

    this.add.image(w / 2, this.centerY - 40, 'ctrl_menuPanel').setScale(1.22, 1.55);

    this.previewSprite = this.add.sprite(w / 2, this.centerY - 90, 'hero_idle', 0).setScale(2.2);
    this.nameTxt = this.add.bitmapText(w / 2, this.centerY - 8, 'font_big', '').setOrigin(0.5).setScale(0.95);
    this.descTxt = this.add.bitmapText(w / 2, this.centerY + 22, 'font', '').setOrigin(0.5).setScale(1.0);

    const prevBtn = this.add.image(56, this.centerY - 90, 'ctrl_btnLeft').setScale(0.9).setInteractive({ useHandCursor: true });
    const nextBtn = this.add.image(w - 56, this.centerY - 90, 'ctrl_btnRight').setScale(0.9).setInteractive({ useHandCursor: true });
    prevBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.index = (this.index - 1 + SKINS.length) % SKINS.length;
      this.refresh();
    });
    nextBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.index = (this.index + 1) % SKINS.length;
      this.refresh();
    });

    createPixelButton(
      this,
      w / 2,
      this.centerY + 86,
      'POSE: IDLE / RUN / SWING',
      () => {
        this.previewMode =
          this.previewMode === 'idle' ? 'run' : this.previewMode === 'run' ? 'swing' : 'idle';
        this.refresh();
      },
      { scaleX: 1.25, scaleY: 0.72, fontScale: 0.92 },
    );

    this.actionContainer = this.add.container(0, 0);
    this.refresh();
  }

  private refresh(): void {
    const save = loadSave();
    const skin = SKINS[this.index];
    const w = this.scale.width;
    ensureSkinHeroAssets(this, skin.id);

    this.walletTxt.setText(`${save.coins}`);
    this.nameTxt.setText(skin.name);
    this.descTxt.setText(skin.description.toUpperCase());

    const baseSheet =
      this.previewMode === 'idle'
        ? 'hero_idle'
        : this.previewMode === 'run'
          ? 'hero_run'
          : 'hero_swing';
    this.previewSprite.setTexture(heroSheetKey(baseSheet, skin.id), 0);
    this.previewSprite.play(heroAnimKey(this.previewMode, skin.id));

    this.actionContainer.removeAll(true);

    const unlocked = save.unlockedSkins.includes(skin.id);
    const equipped = save.selectedSkin === skin.id;
    const actionY = this.centerY + 154;

    if (equipped) {
      const badge = this.add
        .bitmapText(w / 2, actionY, 'font_big', 'EQUIPPED')
        .setOrigin(0.5)
        .setTint(0x68ff9a);
      this.actionContainer.add(badge);
    } else if (unlocked) {
      const btn = createPixelButton(
        this,
        w / 2,
        actionY,
        'EQUIP SUIT',
        () => {
          const cur = loadSave();
          cur.selectedSkin = skin.id;
          writeSave(cur);
          this.refresh();
        },
        { scaleX: 1.1, scaleY: 0.9, fontScale: 1.2, tint: 0x68ff9a },
      );
      this.actionContainer.add(btn);
    } else if (skin.unlock.type === 'coins') {
      const cost = skin.unlock.cost;
      const canBuy = save.coins >= cost;
      const btn = createPixelButton(
        this,
        w / 2,
        actionY,
        `UNLOCK (${cost} COINS)`,
        () => {
          const cur = loadSave();
          if (cur.coins < cost) return;
          cur.coins -= cost;
          if (!cur.unlockedSkins.includes(skin.id)) cur.unlockedSkins.push(skin.id);
          cur.selectedSkin = skin.id;
          writeSave(cur);
          AudioManager.playSfx('coin');
          this.refresh();
        },
        { scaleX: 1.25, scaleY: 0.9, fontScale: 1.05, tint: canBuy ? 0xffd27a : 0x707888 },
      );
      this.actionContainer.add(btn);
    } else {
      const lockTxt = this.add
        .bitmapText(w / 2, actionY, 'font', 'UNLOCK VIA ACHIEVEMENT')
        .setOrigin(0.5)
        .setTint(0xffaa60);
      this.actionContainer.add(lockTxt);
    }
  }
}
