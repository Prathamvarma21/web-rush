import Phaser from 'phaser';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { HEROES, type HeroDef } from '../config/heroRegistry';
import { loadSave, selectHero, unlockHero } from '../../storage/saveData';
import { heroAnimKey, heroSheetKey } from '../systems/AssetLoader';
import { ensureHeroAnimations, heroAnimName, heroSheetTextureKey, preloadAllMultiverseHeroes } from '../systems/HeroAssetLoader';
import { createPixelButton } from '../ui/MenuHelpers';
import { AudioManager } from '../systems/AudioManager';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

export class SkinsScene extends Phaser.Scene {
  private index = 0;
  private previewMode: 'idle' | 'run' | 'power' = 'idle';
  private previewSprite!: Phaser.GameObjects.Sprite;
  private nameTxt!: Phaser.GameObjects.BitmapText;
  private rarityTxt!: Phaser.GameObjects.BitmapText;
  private descTxt!: Phaser.GameObjects.BitmapText;
  private walletTxt!: Phaser.GameObjects.BitmapText;
  private actionContainer!: Phaser.GameObjects.Container;
  private centerY = 260;

  constructor() {
    super('SkinsScene');
  }

  preload(): void {
    preloadAllMultiverseHeroes(this);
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
    this.index = Math.max(0, HEROES.findIndex((h) => h.id === save.selectedHero));

    const w = this.scale.width;
    const h = this.scale.height;
    const safeTop = getSafeInsets(this).top;
    this.centerY = Math.round(h * 0.36);

    placeCoverBackdrop(this, 'menu_levels_bg');

    const backBtn = this.add.image(28, 30 + safeTop, 'ctrl_btnBack').setScale(0.75).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(w / 2, 26 + safeTop, 'font_big', 'SELECT HERO').setOrigin(0.5).setScale(0.95).setTint(0xffd044);

    this.add.image(w - 76, 28 + safeTop, 'hud_coinIcon').setScale(0.6);
    this.walletTxt = this.add.bitmapText(w - 60, 21 + safeTop, 'font', `${save.coins}`).setScale(1.15);

    // Dark navy hero showcase panel with steel-blue border & red corner accents
    const panelW = Math.min(340, w - 20);
    const panelBg = this.add.rectangle(w / 2, this.centerY + 24, panelW, 210, 0x171e32, 0.92).setStrokeStyle(2, 0x40516c);
    const cornerTL = this.add.rectangle(w / 2 - panelW / 2 + 5, this.centerY - 78, 8, 8, 0xe43b43);
    const cornerTR = this.add.rectangle(w / 2 + panelW / 2 - 5, this.centerY - 78, 8, 8, 0xe43b43);
    void panelBg;
    void cornerTL;
    void cornerTR;

    this.previewSprite = this.add.sprite(w / 2, this.centerY - 36, 'hero_idle', 0).setScale(1.9);
    this.nameTxt = this.add.bitmapText(w / 2, this.centerY + 14, 'font_big', '').setOrigin(0.5).setScale(0.9).setTint(0xffd044);
    this.rarityTxt = this.add.bitmapText(w / 2, this.centerY + 34, 'font', '').setOrigin(0.5).setScale(0.85);
    this.descTxt = this.add.bitmapText(w / 2, this.centerY + 52, 'font', '').setOrigin(0.5).setScale(0.76).setTint(0xd8e8ff);

    const prevBtn = this.add.image(42, this.centerY - 36, 'ctrl_btnLeft').setScale(0.85).setInteractive({ useHandCursor: true });
    const nextBtn = this.add.image(w - 42, this.centerY - 36, 'ctrl_btnRight').setScale(0.85).setInteractive({ useHandCursor: true });
    prevBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.index = (this.index - 1 + HEROES.length) % HEROES.length;
      this.refresh();
    });
    nextBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.index = (this.index + 1) % HEROES.length;
      this.refresh();
    });

    // Animation preview buttons: IDLE / RUN / POWER
    const modes: Array<'idle' | 'run' | 'power'> = ['idle', 'run', 'power'];
    modes.forEach((m, idx) => {
      createPixelButton(
        this,
        w / 2 + (idx - 1) * 76,
        this.centerY + 80,
        m.toUpperCase(),
        () => {
          this.previewMode = m;
          this.refresh();
        },
        { scaleX: 0.44, scaleY: 0.58, fontScale: 0.85, tint: 0x56d9f5 },
      );
    });

    this.actionContainer = this.add.container(0, 0);
    this.refresh();
  }

  private refresh(): void {
    const save = loadSave();
    const hero: HeroDef = HEROES[this.index];
    const w = this.scale.width;

    if (hero.id !== 'crimson') {
      ensureHeroAnimations(this, hero.id);
    }

    this.walletTxt.setText(`${save.coins}`);
    this.nameTxt.setText(hero.name);
    this.rarityTxt.setText(`${hero.rarity}  |  ${hero.abilityName}`).setTint(hero.rarityColor);
    this.descTxt.setText(hero.description.toUpperCase());

    if (hero.id === 'crimson') {
      const sheet = this.previewMode === 'idle' ? 'hero_idle' : this.previewMode === 'run' ? 'hero_run' : 'hero_swing';
      const anim = this.previewMode === 'power' ? 'swing' : this.previewMode;
      this.previewSprite.setTexture(heroSheetKey(sheet, save.selectedSkin), 0);
      this.previewSprite.play(heroAnimKey(anim, save.selectedSkin));
    } else {
      this.previewSprite.setTexture(heroSheetTextureKey(hero.id, this.previewMode), 0);
      this.previewSprite.play(heroAnimName(hero.id, this.previewMode));
    }

    // Action Buttons: UNLOCK / EQUIP / EQUIPPED (centered)
    this.actionContainer.removeAll(true);
    const unlocked = save.unlockedHeroes.includes(hero.id);
    const equipped = save.selectedHero === hero.id;
    const actionY = this.centerY + 158;

    if (equipped) {
      const badge = this.add.bitmapText(w / 2, actionY, 'font_big', 'EQUIPPED').setOrigin(0.5).setScale(0.95).setTint(0x68ff9a);
      this.actionContainer.add(badge);
    } else if (unlocked) {
      const btn = createPixelButton(
        this,
        w / 2,
        actionY,
        'EQUIP',
        () => {
          const cur = loadSave();
          selectHero(cur, hero.id);
          this.refresh();
        },
        { scaleX: 0.95, scaleY: 0.88, fontScale: 1.05, tint: 0x68ff9a },
      );
      this.actionContainer.add(btn);
    } else {
      const canBuy = save.coins >= hero.unlockCost;
      const btn = createPixelButton(
        this,
        w / 2,
        actionY,
        `UNLOCK (${hero.unlockCost})`,
        () => {
          const cur = loadSave();
          const res = unlockHero(cur, hero.id);
          if (res.ok) {
            AudioManager.playSfx('win', 0.6);
            this.refresh();
          }
        },
        { scaleX: 1.05, scaleY: 0.88, fontScale: 0.95, tint: canBuy ? 0xffd044 : 0x7a8098 },
      );
      this.actionContainer.add(btn);
    }
  }
}
