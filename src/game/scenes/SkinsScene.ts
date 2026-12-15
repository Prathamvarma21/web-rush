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
  private statsContainer!: Phaser.GameObjects.Container;
  private galleryContainer!: Phaser.GameObjects.Container;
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
    const panelBg = this.add.rectangle(w / 2, this.centerY + 42, panelW, 250, 0x171e32, 0.92).setStrokeStyle(2, 0x40516c);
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

    this.statsContainer = this.add.container(0, 0);
    this.galleryContainer = this.add.container(0, 0);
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

    // Stat Bars
    this.statsContainer.removeAll(true);
    const statItems: Array<[string, number, number]> = [
      ['SPD', hero.stats.speed, 0x56d9f5],
      ['ATK', hero.stats.attack, 0xe43b43],
      ['MOB', hero.stats.mobility, 0x68ff9a],
      ['DUR', hero.stats.durability, 0xffd044],
    ];
    statItems.forEach(([lbl, val, col], i) => {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const sx = w / 2 - 125 + colIdx * 134;
      const sy = this.centerY + 112 + rowIdx * 20;
      const t = this.add.bitmapText(sx, sy, 'font', lbl).setOrigin(0, 0.5).setScale(0.75);
      const bg = this.add.rectangle(sx + 34, sy, 74, 8, 0x0c1120).setOrigin(0, 0.5).setStrokeStyle(1, 0x40516c);
      const fill = this.add.rectangle(sx + 35, sy, Math.round((val / 10) * 72), 6, col).setOrigin(0, 0.5);
      this.statsContainer.add([t, bg, fill]);
    });

    // 10-Hero Gallery Strip (2 rows x 5 columns)
    this.galleryContainer.removeAll(true);
    const galTop = this.centerY + 190;
    HEROES.forEach((hDef, i) => {
      const gx = w / 2 + ((i % 5) - 2) * 58;
      const gy = galTop + Math.floor(i / 5) * 46;
      const unlocked = save.unlockedHeroes.includes(hDef.id);
      const equipped = save.selectedHero === hDef.id;
      const selected = i === this.index;

      const box = this.add
        .rectangle(gx, gy, 48, 38, 0x171e32, 0.95)
        .setStrokeStyle(selected ? 2 : 1, equipped ? 0x68ff9a : selected ? 0xffd044 : 0x40516c)
        .setInteractive({ useHandCursor: true });
      const iconKey = this.textures.exists(`ui_icon_${hDef.id}`) ? `ui_icon_${hDef.id}` : 'ctrl_btnWeb';
      const icon = this.add.image(gx, gy - 2, iconKey).setScale(0.55).setAlpha(unlocked ? 1 : 0.45);
      const tag = this.add
        .bitmapText(gx, gy + 13, 'font', equipped ? 'EQP' : unlocked ? hDef.id.slice(0, 4).toUpperCase() : `${hDef.unlockCost}`)
        .setOrigin(0.5)
        .setScale(0.6)
        .setTint(equipped ? 0x68ff9a : unlocked ? 0xffffff : 0xffd044);

      box.on('pointerdown', () => {
        AudioManager.playSfx('click');
        this.index = i;
        this.refresh();
      });
      this.galleryContainer.add([box, icon, tag]);
    });

    // Action Buttons: UNLOCK / EQUIP / EQUIPPED + TRY HERO
    this.actionContainer.removeAll(true);
    const unlocked = save.unlockedHeroes.includes(hero.id);
    const equipped = save.selectedHero === hero.id;
    const actionY = galTop + 98;

    if (equipped) {
      const badge = this.add.bitmapText(w / 2 - 58, actionY, 'font_big', 'EQUIPPED').setOrigin(0.5).setScale(0.85).setTint(0x68ff9a);
      this.actionContainer.add(badge);
    } else if (unlocked) {
      const btn = createPixelButton(
        this,
        w / 2 - 58,
        actionY,
        'EQUIP',
        () => {
          const cur = loadSave();
          selectHero(cur, hero.id);
          this.refresh();
        },
        { scaleX: 0.72, scaleY: 0.82, fontScale: 1.0, tint: 0x68ff9a },
      );
      this.actionContainer.add(btn);
    } else {
      const canBuy = save.coins >= hero.unlockCost;
      const btn = createPixelButton(
        this,
        w / 2 - 58,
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
        { scaleX: 0.84, scaleY: 0.82, fontScale: 0.9, tint: canBuy ? 0xffd044 : 0x7a8098 },
      );
      this.actionContainer.add(btn);
    }

    const tryBtn = createPixelButton(
      this,
      w / 2 + 68,
      actionY,
      'TRY HERO',
      () => {
        this.scene.start('GameScene', { mode: 'endless', heroId: hero.id, training: true });
      },
      { scaleX: 0.72, scaleY: 0.82, fontScale: 0.95, tint: 0x56d9f5 },
    );
    this.actionContainer.add(tryBtn);
  }
}
