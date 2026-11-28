import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config/gameConfig';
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

    const bg = this.add.image(GAME_W / 2, GAME_H / 2, 'menu_levels_bg');
    bg.setDisplaySize(GAME_W, GAME_H);

    const backBtn = this.add.image(28, 30, 'ctrl_btnBack').setScale(0.75).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(GAME_W / 2, 28, 'font_big', 'HERO SKINS').setOrigin(0.5).setScale(0.95);

    this.add.image(GAME_W - 76, 28, 'hud_coinIcon').setScale(0.6);
    this.walletTxt = this.add.bitmapText(GAME_W - 60, 21, 'font', `${save.coins}`).setScale(1.15);

    this.add.image(GAME_W / 2, 236, 'ctrl_menuPanel').setScale(1.22, 1.55);

    this.previewSprite = this.add.sprite(GAME_W / 2, 185, 'hero_idle', 0).setScale(2.2);
    this.nameTxt = this.add.bitmapText(GAME_W / 2, 268, 'font_big', '').setOrigin(0.5).setScale(0.95);
    this.descTxt = this.add.bitmapText(GAME_W / 2, 298, 'font', '').setOrigin(0.5).setScale(1.0);

    const prevBtn = this.add.image(56, 185, 'ctrl_btnLeft').setScale(0.9).setInteractive({ useHandCursor: true });
    const nextBtn = this.add.image(GAME_W - 56, 185, 'ctrl_btnRight').setScale(0.9).setInteractive({ useHandCursor: true });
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

    // Toggle preview animation pose
    createPixelButton(
      this,
      GAME_W / 2,
      362,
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

    if (equipped) {
      const badge = this.add
        .bitmapText(GAME_W / 2, 432, 'font_big', 'EQUIPPED')
        .setOrigin(0.5)
        .setTint(0x68ff9a);
      this.actionContainer.add(badge);
    } else if (unlocked) {
      const btn = createPixelButton(
        this,
        GAME_W / 2,
        432,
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
        GAME_W / 2,
        432,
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
        .bitmapText(GAME_W / 2, 432, 'font', 'UNLOCK VIA ACHIEVEMENT')
        .setOrigin(0.5)
        .setTint(0xffaa60);
      this.actionContainer.add(lockTxt);
    }
  }
}
