import Phaser from 'phaser';
import { STORY_LEVELS, TIME_ATTACK_ROUTES, type StoryLevelDef } from '../config/gameConfig';
import { getMissionConfig } from '../config/missionConfig';
import { THEMES } from '../config/themes';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { getRankScore, getRankTier, isStoryLevelUnlocked, loadSave } from '../../storage/saveData';
import { createPixelButton } from '../ui/MenuHelpers';
import { AudioManager } from '../systems/AudioManager';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

const CARD_H = 84;
const CARD_GAP = 8;
const CARD_STEP = CARD_H + CARD_GAP;

export class LevelSelectScene extends Phaser.Scene {
  private tab: 'story' | 'timeattack' = 'story';
  private listContainer!: Phaser.GameObjects.Container;
  private scrollContainer: Phaser.GameObjects.Container | null = null;
  private scrollMaskGfx: Phaser.GameObjects.Graphics | null = null;
  private previewMasks: Phaser.GameObjects.Graphics[] = [];
  private scrollThumb: Phaser.GameObjects.Rectangle | null = null;
  private toastText: Phaser.GameObjects.BitmapText | null = null;
  private safeTop = 0;
  private safeBottom = 0;

  private scrollY = 0;
  private minScrollY = 0;
  private scrollAreaTop = 104;
  private scrollAreaBottom = 620;
  private dragging = false;
  private dragStartY = 0;
  private dragStartScrollY = 0;
  private totalDragDist = 0;
  private pointerDownInside = false;
  private readyAtMs = 0;

  constructor() {
    super('LevelSelectScene');
  }

  init(data?: { tab?: 'story' | 'timeattack' }): void {
    this.tab = data?.tab ?? 'story';
  }

  create(): void {
    this.pointerDownInside = false;
    this.dragging = false;
    this.readyAtMs = this.time.now + 220;
    AudioManager.attach(this);
    setPlatformCallbacks({
      onBackButton: () => {
        this.scene.start('MenuScene');
        return true;
      },
    });

    const w = this.scale.width;
    const insets = getSafeInsets(this);
    this.safeTop = insets.top;
    this.safeBottom = insets.bottom;

    placeCoverBackdrop(this, 'menu_levels_bg');

    const backBtn = this.add
      .image(28, 30 + this.safeTop, 'ctrl_btnBack')
      .setScale(0.75)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(w / 2, 26 + this.safeTop, 'font_big', 'SELECT MISSION').setOrigin(0.5).setScale(0.9);

    this.listContainer = this.add.container(0, 0);
    this.setupScrollInput();
    this.renderList();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.clearScrollArtifacts();
    });
  }

  private setupScrollInput(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.pointerDownInside = true;
      if (this.tab !== 'story' || p.y < this.scrollAreaTop || p.y > this.scrollAreaBottom) return;
      this.dragging = true;
      this.dragStartY = p.y;
      this.dragStartScrollY = this.scrollY;
      this.totalDragDist = 0;
    });

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.dragging || !p.isDown || this.tab !== 'story') return;
      const dy = p.y - this.dragStartY;
      this.totalDragDist = Math.max(this.totalDragDist, Math.abs(dy));
      this.applyScroll(this.dragStartScrollY + dy);
    });

    this.input.on('pointerup', () => {
      this.dragging = false;
      this.time.delayedCall(0, () => {
        this.pointerDownInside = false;
      });
    });

    this.input.on('wheel', (_p: Phaser.Input.Pointer, _objs: unknown[], _dx: number, dy: number) => {
      if (this.tab !== 'story') return;
      this.applyScroll(this.scrollY - dy * 0.6);
    });
  }

  private applyScroll(nextY: number): void {
    this.scrollY = Phaser.Math.Clamp(nextY, this.minScrollY, 0);
    if (this.scrollContainer) {
      this.scrollContainer.y = this.scrollY;
    }
    if (this.scrollThumb && this.minScrollY < 0) {
      const trackH = this.scrollAreaBottom - this.scrollAreaTop - 16;
      const pct = -this.scrollY / -this.minScrollY;
      this.scrollThumb.y = this.scrollAreaTop + 8 + pct * Math.max(0, trackH - this.scrollThumb.height);
    }
  }

  private clearScrollArtifacts(): void {
    this.scrollMaskGfx?.destroy();
    this.scrollMaskGfx = null;
    for (const m of this.previewMasks) m.destroy();
    this.previewMasks = [];
    this.scrollContainer = null;
    this.scrollThumb = null;
  }

  private renderList(): void {
    this.clearScrollArtifacts();
    this.listContainer.removeAll(true);
    this.scrollY = 0;

    const save = loadSave();
    const w = this.scale.width;
    const h = this.scale.height;

    const storyTab = createPixelButton(
      this,
      w / 2 - 74,
      68 + this.safeTop,
      'STORY (10)',
      () => {
        this.tab = 'story';
        this.renderList();
      },
      { scaleX: 0.7, scaleY: 0.7, fontScale: 1.0, tint: this.tab === 'story' ? 0xffd27a : 0xffffff },
    );

    const taTab = createPixelButton(
      this,
      w / 2 + 74,
      68 + this.safeTop,
      'TIME ATTACK',
      () => {
        this.tab = 'timeattack';
        this.renderList();
      },
      { scaleX: 0.7, scaleY: 0.7, fontScale: 1.0, tint: this.tab === 'timeattack' ? 0xffd27a : 0xffffff },
    );
    this.listContainer.add([storyTab, taTab]);

    if (this.tab === 'story') {
      const rankScore = getRankScore(save);
      const rankTier = getRankTier(rankScore);
      const unlockedCount = STORY_LEVELS.filter((l) => isStoryLevelUnlocked(save, l)).length;

      const rankBarBg = this.add.rectangle(w / 2, 92 + this.safeTop, w - 24, 16, 0x0c1324, 0.85).setStrokeStyle(1, 0x3b5882);
      const rankTxt = this.add
        .bitmapText(18, 92 + this.safeTop, 'font', `RANK: ${rankTier.name} (${rankScore})`)
        .setOrigin(0, 0.5)
        .setScale(0.76)
        .setTint(rankTier.color);
      const openTxt = this.add
        .bitmapText(w - 18, 92 + this.safeTop, 'font', `OPEN: ${unlockedCount}/10`)
        .setOrigin(1, 0.5)
        .setScale(0.76)
        .setTint(0x68ff9a);
      this.listContainer.add([rankBarBg, rankTxt, openTxt]);

      this.scrollAreaTop = 104 + this.safeTop;
      this.scrollAreaBottom = h - 18 - this.safeBottom;
      const viewH = Math.max(120, this.scrollAreaBottom - this.scrollAreaTop);
      const contentH = STORY_LEVELS.length * CARD_STEP;
      this.minScrollY = Math.min(0, viewH - contentH);

      const scrollCont = this.add.container(0, 0);
      this.scrollContainer = scrollCont;
      this.listContainer.add(scrollCont);

      const maskGfx = this.add.graphics().setVisible(false);
      maskGfx.fillStyle(0xffffff);
      maskGfx.fillRect(0, this.scrollAreaTop, w, viewH);
      this.scrollMaskGfx = maskGfx;
      scrollCont.setMask(maskGfx.createGeometryMask());

      const cardW = Math.min(540, w - 28);
      const cardX = Math.round((w - cardW) / 2);

      STORY_LEVELS.forEach((lvl, idx) => {
        const cardTop = this.scrollAreaTop + 2 + idx * CARD_STEP;
        const card = this.buildStoryCard(lvl, cardX, cardTop, cardW, save);
        scrollCont.add(card);
      });

      if (this.minScrollY < 0) {
        const trackH = viewH - 16;
        const track = this.add.rectangle(w - 7, this.scrollAreaTop + viewH / 2, 3, trackH, 0x1a2642, 0.85);
        const thumbH = Math.max(28, Math.round((viewH / contentH) * trackH));
        const thumb = this.add.rectangle(w - 7, this.scrollAreaTop + 8 + thumbH / 2, 4, thumbH, 0xffd02c, 0.9);
        this.scrollThumb = thumb;
        this.listContainer.add([track, thumb]);
      }

      const toast = this.add
        .bitmapText(w / 2, h - 12 - this.safeBottom, 'font', '')
        .setOrigin(0.5, 1)
        .setScale(0.78)
        .setTint(0xffd02c)
        .setDepth(50)
        .setVisible(false);
      this.toastText = toast;
      this.listContainer.add(toast);
    } else {
      const baseTop = Math.round(h * 0.24) + this.safeTop;
      TIME_ATTACK_ROUTES.forEach((route, idx) => {
        const y = baseTop + idx * 108;
        const bestMs = save.timeAttackBestMs[route.id];
        const panel = this.add
          .image(w / 2, y, 'ctrl_menuPanel')
          .setScale(1.25, 0.72)
          .setInteractive({ useHandCursor: true });

        const title = this.add.bitmapText(w / 2, y - 22, 'font_big', route.name.toUpperCase()).setOrigin(0.5).setScale(0.8);
        const info = this.add
          .bitmapText(w / 2, y, 'font', `${route.targetDistance}M  |  LIMIT ${route.timeLimitSec}S  |  GOLD <= ${route.goldSec}S`)
          .setOrigin(0.5)
          .setScale(0.85)
          .setTint(0x9ae8f6);
        const bestTxt = this.add
          .bitmapText(
            w / 2,
            y + 20,
            'font',
            bestMs ? `BEST: ${(bestMs / 1000).toFixed(2)}S` : 'NO RECORD YET',
          )
          .setOrigin(0.5)
          .setScale(1.0)
          .setTint(0xffd02c);

        panel.on('pointerdown', () => {
          AudioManager.playSfx('click');
          this.scene.start('GameScene', { mode: 'timeattack', routeId: route.id });
        });

        this.listContainer.add([panel, title, info, bestTxt]);
      });
    }
  }

  private buildStoryCard(
    lvl: StoryLevelDef,
    cardX: number,
    cardTop: number,
    cardW: number,
    save: ReturnType<typeof loadSave>,
  ): Phaser.GameObjects.Container {
    const unlocked = isStoryLevelUnlocked(save, lvl);
    const stars = save.storyStars[lvl.id] ?? 0;
    const card = this.add.container(0, 0);

    const bg = this.add
      .rectangle(cardX + cardW / 2, cardTop + CARD_H / 2, cardW, CARD_H, unlocked ? 0x131d36 : 0x0e1424, 0.94)
      .setStrokeStyle(2, unlocked ? 0x4ca8e8 : 0x3b455e);
    card.add(bg);

    const prevX = cardX + 10;
    const prevY = cardTop + 10;
    const prevW = 82;
    const prevH = 64;
    const prevCont = this.createPreviewThumb(lvl, prevX, prevY, prevW, prevH, unlocked);
    card.add(prevCont);

    const textX = prevX + prevW + 10;
    const rightX = cardX + cardW - 10;

    const title = this.add
      .bitmapText(textX, cardTop + 16, 'font', `${lvl.id}. ${lvl.name.toUpperCase()}`)
      .setOrigin(0, 0.5)
      .setScale(0.95)
      .setTint(unlocked ? 0xffffff : 0x9aa4bc);

    const starStr = unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'LOCKED';
    const starTxt = this.add
      .bitmapText(rightX, cardTop + 16, 'font', starStr)
      .setOrigin(1, 0.5)
      .setScale(unlocked ? 0.92 : 0.72)
      .setTint(unlocked ? 0xffd02c : 0xff8a8a);

    const subStr = unlocked
      ? `${lvl.theme.toUpperCase()}  •  ${lvl.targetDistance}M`
      : `CLEAR #${lvl.id - 1} OR ${lvl.requiredRank} RANK`;
    const sub = this.add
      .bitmapText(textX, cardTop + 36, 'font', subStr)
      .setOrigin(0, 0.5)
      .setScale(0.76)
      .setTint(unlocked ? 0x9ae8f6 : 0xffc470);

    const maxDescChars = 28;
    const descClean =
      lvl.description.length > maxDescChars ? `${lvl.description.slice(0, maxDescChars - 2)}..` : lvl.description;
    const desc = this.add
      .bitmapText(textX, cardTop + 56, 'font', descClean.toUpperCase())
      .setOrigin(0, 0.5)
      .setScale(0.68)
      .setTint(0xb8c4dc);

    card.add([title, starTxt, sub, desc]);

    if (unlocked) {
      const playBadge = this.add
        .bitmapText(rightX, cardTop + 66, 'font', 'PLAY >')
        .setOrigin(1, 0.5)
        .setScale(0.78)
        .setTint(0x68ff9a);
      card.add(playBadge);
    }

    bg.setInteractive({ useHandCursor: unlocked });
    bg.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerDownInside || this.time.now < this.readyAtMs) return;
      if (this.totalDragDist >= 10) return;
      if (pointer.y < this.scrollAreaTop || pointer.y > this.scrollAreaBottom) return;
      AudioManager.playSfx('click');
      if (unlocked) {
        this.scene.start('GameScene', { mode: 'story', levelId: lvl.id });
      } else {
        this.showUnlockHint(`CLEAR LEVEL ${lvl.id - 1} OR REACH ${lvl.requiredRank} RANK PTS!`);
      }
    });

    return card;
  }

  private createPreviewThumb(
    lvl: StoryLevelDef,
    x: number,
    y: number,
    w: number,
    h: number,
    unlocked: boolean,
  ): Phaser.GameObjects.Container {
    const cont = this.add.container(0, 0);
    const missionCfg = getMissionConfig(lvl.id);

    if (missionCfg && this.textures.exists(missionCfg.previewKey)) {
      const img = this.add.image(x + w / 2, y + h / 2, missionCfg.previewKey).setDisplaySize(w, h);
      if (!unlocked) img.setTint(0x8892a8);
      cont.add(img);
    } else {
      const theme = THEMES[lvl.theme];
      const sky = this.add.image(x + w / 2, y + h / 2, 'bg_sky').setDisplaySize(w, h).setTint(theme.skyTint);
      const far = this.add.image(x + w / 2, y + h - 22, 'bg_skyline_far').setDisplaySize(w, 44).setTint(theme.farTint);
      const near = this.add.image(x + w / 2, y + h - 18, 'bg_skyline_near').setDisplaySize(w, 36).setTint(theme.nearTint);
      const bld = this.add
        .image(x + 22, y + h - 14, lvl.previewBuilding)
        .setDisplaySize(34, 42)
        .setTint(theme.buildingTint);
      const hero = this.add.sprite(x + 56, y + 34, 'hero_swing', 0).setScale(0.45);
      cont.add([sky, far, near, bld, hero]);
      if (lvl.previewEnemy && this.textures.exists(lvl.previewEnemy)) {
        cont.add(this.add.sprite(x + 66, y + 18, lvl.previewEnemy, 0).setScale(0.36));
      }
      if (!unlocked) {
        cont.add(this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x080d1a, 0.45));
      }
    }

    const border = this.add.rectangle(x + w / 2, y + h / 2, w, h).setStrokeStyle(2, unlocked ? 0xffd02c : 0x56607a);
    cont.add(border);
    return cont;
  }

  private showUnlockHint(msg: string): void {
    if (!this.toastText) return;
    this.toastText.setText(msg).setVisible(true);
    this.time.delayedCall(2200, () => {
      this.toastText?.setVisible(false);
    });
  }
}
