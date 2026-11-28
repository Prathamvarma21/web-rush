import Phaser from 'phaser';
import {
  PHYSICS,
  STORY_LEVELS,
  TIME_ATTACK_ROUTES,
  type GameMode,
  type StoryLevelDef,
  type TimeAttackRouteDef,
} from '../config/gameConfig';
import { placeCoverBackdrop } from '../config/viewport';
import { THEMES } from '../config/themes';
import { loadSave, recordHighScore, unlockAchievement, writeSave } from '../../storage/saveData';
import { setPlatformCallbacks, triggerHaptic } from '../../platform/capacitorBridge';
import { AudioManager } from '../systems/AudioManager';
import { Hero } from '../entities/Hero';
import { EnemyManager } from '../entities/Enemy';
import { WebSwinger } from '../physics/WebSwinger';
import { CityGenerator } from '../generators/CityGenerator';
import { ParallaxBackdrop } from '../ui/ParallaxBackdrop';
import { TouchControls } from '../controls/TouchControls';
import { HudOverlay } from '../ui/HudOverlay';
import { createPixelButton } from '../ui/MenuHelpers';

export interface GameLaunchData {
  mode: GameMode;
  levelId?: number;
  routeId?: string;
}

const PIXELS_PER_METER = 24;

export class GameScene extends Phaser.Scene {
  private mode: GameMode = 'endless';
  private storyDef: StoryLevelDef | null = null;
  private taDef: TimeAttackRouteDef | null = null;

  private hero!: Hero;
  private webSwinger!: WebSwinger;
  private enemyMgr!: EnemyManager;
  private cityGen!: CityGenerator;
  private parallax!: ParallaxBackdrop;
  private touch!: TouchControls;
  private hud!: HudOverlay;

  private overlayContainer: Phaser.GameObjects.Container | null = null;
  private paused = false;
  private ended = false;
  private startX = 0;
  private maxDistMeters = 0;
  private runScore = 0;
  private runCoins = 0;
  private swingCombo = 0;
  private elapsedMs = 0;
  private perfStepAccumMs = 0;
  private vfxPool: Phaser.GameObjects.Sprite[] = [];

  constructor() {
    super('GameScene');
  }

  init(data?: GameLaunchData): void {
    this.mode = data?.mode ?? 'endless';
    this.storyDef =
      this.mode === 'story'
        ? (STORY_LEVELS.find((l) => l.id === (data?.levelId ?? 1)) ?? STORY_LEVELS[0])
        : null;
    this.taDef =
      this.mode === 'timeattack'
        ? (TIME_ATTACK_ROUTES.find((r) => r.id === data?.routeId) ?? TIME_ATTACK_ROUTES[0])
        : null;
  }

  create(): void {
    const save = loadSave();
    AudioManager.attach(this);

    this.paused = false;
    this.ended = false;
    this.maxDistMeters = 0;
    this.runScore = 0;
    this.runCoins = 0;
    this.swingCombo = 0;
    this.elapsedMs = 0;
    this.perfStepAccumMs = 0;
    this.vfxPool = [];
    this.overlayContainer = null;

    const themeId = this.storyDef?.theme ?? this.taDef?.theme ?? 'day';
    const theme = THEMES[themeId];

    // Configure world gravity & ensure Matter world is unpaused after restarts
    this.matter.world.setGravity(0, PHYSICS.gravityY);
    this.matter.world.resume();

    this.parallax = new ParallaxBackdrop(this, theme, save.settings.quality === 'high');
    this.enemyMgr = new EnemyManager(this);

    const seed =
      this.mode === 'story'
        ? 4000 + (this.storyDef?.id ?? 1) * 131
        : this.mode === 'timeattack'
          ? 8000 + (this.taDef?.targetDistance ?? 400)
          : Math.floor(Date.now() % 100000);

    this.cityGen = new CityGenerator(this, theme, this.enemyMgr, {
      seed,
      targetMeters: this.storyDef?.targetDistance ?? this.taDef?.targetDistance ?? null,
      hasEnemies: this.storyDef ? this.storyDef.hasEnemies : true,
      enemyRate: this.storyDef ? this.storyDef.enemyRate : this.taDef ? 0.45 : 0.48,
      gapScale: this.storyDef ? this.storyDef.gapScale : 1.05,
    });
    this.cityGen.ensureGeneratedUntil(1500);

    const spawn = this.cityGen.getStartingHeroPos();
    this.startX = spawn.x;
    this.hero = new Hero(this, spawn.x, spawn.y, save.selectedSkin);
    this.webSwinger = new WebSwinger(this);

    this.touch = new TouchControls(this, save.settings.controlMode, () => {
      if (!this.ended) {
        if (this.paused) this.closeOverlay();
        else this.openPause();
      }
    });

    this.hud = new HudOverlay(this, () => {
      if (!this.ended && !this.paused) this.openPause();
    });

    const cam = this.cameras.main;
    const viewH = this.scale.height;
    cam.setRoundPixels(true);
    cam.scrollX = this.hero.sprite.x - 100;
    cam.scrollY = this.hero.sprite.y - viewH * 0.56;

    this.scale.on('resize', this.onScaleResize, this);

    setPlatformCallbacks({
      onPauseRequested: () => {
        if (!this.ended && !this.paused) this.openPause();
      },
      onBackButton: () => {
        if (this.ended) {
          this.scene.start('MenuScene');
          return true;
        }
        if (this.paused) this.closeOverlay();
        else this.openPause();
        return true;
      },
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });
  }

  override update(_time: number, delta: number): void {
    if (this.paused || this.ended) return;

    const save = loadSave();
    const isPerf = save.settings.quality === 'perf';
    if (isPerf) {
      this.perfStepAccumMs += delta;
      if (this.perfStepAccumMs < 30) return;
      delta = Math.min(48, this.perfStepAccumMs);
      this.perfStepAccumMs = 0;
    }

    const dtMs = Math.min(34, delta);
    this.elapsedMs += dtMs;

    const input = this.touch.poll();

    // Web shoot / attach / release
    if (input.webJustPressed && !this.hero.isDead() && this.hero.webEnergy >= 8) {
      const attached = this.webSwinger.tryAttach(
        this.hero.body,
        this.hero.getFacing(),
        this.cityGen.getAnchors(),
      );
      if (attached) {
        this.hero.webEnergy = Math.max(0, this.hero.webEnergy - 8);
        this.swingCombo++;
        this.runScore += 15 * Math.min(8, this.swingCombo);
        AudioManager.playSfx('shoot', 0.5);
        AudioManager.playSfx('attach', 0.48);
        triggerHaptic('light');
        this.spawnVfx('fx_web_hit', attached.anchor.x, attached.anchor.y);

        const curSave = loadSave();
        unlockAchievement(curSave, 'first_swing');
        if (this.swingCombo >= 5) unlockAchievement(curSave, 'combo_5');
      }
    }

    if (input.webJustReleased && this.webSwinger.isAttached()) {
      this.webSwinger.detach(this.hero.body, true);
      AudioManager.playSfx('release', 0.45);
    }

    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const isSwinging = this.webSwinger.isAttached();
    const isShooting = this.webSwinger.isShootingAnim();

    this.hero.update(
      dtMs,
      input,
      isSwinging,
      isShooting,
      (anim, vx, vy) => this.spawnVfx(anim, vx, vy),
      () => this.cameras.main.shake(110, 0.007),
    );

    if (isSwinging) {
      this.webSwinger.update(
        dtMs,
        this.hero.body,
        this.hero.getHandWorldPos(isShooting),
        moveDir,
        input.up,
      );
    }

    // Combo completion / safe respawn position tracking when grounded
    if (this.hero.isGrounded() && !isSwinging && !this.hero.isDead()) {
      if (this.swingCombo >= 2) {
        const bonus = this.swingCombo * 50;
        this.runScore += bonus;
        this.showFloatingText(this.hero.sprite.x, this.hero.sprite.y - 34, `PERFECT +${bonus}`, 0x68ff9a);
      }
      this.swingCombo = 0;
      this.hero.lastSafePos = { x: this.hero.sprite.x, y: this.hero.sprite.y - 8 };
    }

    // Procedural generation ahead & pruning behind camera
    const cam = this.cameras.main;
    this.cityGen.ensureGeneratedUntil(this.hero.sprite.x + 1200);
    this.cityGen.pruneBehind(cam.scrollX - 520);

    // Collectibles, checkpoints & goal detection
    this.cityGen.checkCollectiblesAndProgress(
      this.hero.sprite.x,
      this.hero.sprite.y,
      (kind, cx, cy) => {
        if (kind === 'coin') {
          this.runCoins += 1;
          this.runScore += 25;
          AudioManager.playSfx('coin', 0.55);
          this.spawnVfx('fx_coin_spark', cx, cy);
        } else if (kind === 'energy') {
          this.hero.webEnergy = 100;
          this.runScore += 40;
          AudioManager.playSfx('coin', 0.5);
          this.spawnVfx('fx_checkpoint', cx, cy);
        } else if (kind === 'heart') {
          this.hero.health = Math.min(this.hero.maxHealth, this.hero.health + 35);
          AudioManager.playSfx('coin', 0.5);
          this.spawnVfx('fx_impact', cx, cy);
        } else if (kind === 'star') {
          this.runCoins += 5;
          this.runScore += 150;
          AudioManager.playSfx('win', 0.45);
          this.spawnVfx('fx_coin_spark', cx, cy);
        }
      },
      (cpx, cpy) => {
        this.hero.lastSafePos = { x: cpx, y: cpy - 14 };
        this.spawnVfx('fx_checkpoint', cpx, cpy);
        this.showFloatingText(cpx, cpy - 28, 'CHECKPOINT!', 0x4ae8ff);
        AudioManager.playSfx('attach', 0.55);
      },
      () => {
        this.handleVictory();
      },
    );

    // Enemies update & collision
    this.enemyMgr.update(dtMs, this.elapsedMs / 1000, this.hero.sprite.x, this.hero.sprite.y, (enemy) => {
      if (this.hero.isDead()) return;
      const heroVy = this.hero.body.velocity.y;
      const enemyCenterY = enemy.kind === 'robot' ? enemy.sprite.y - 18 : enemy.sprite.y;
      if (heroVy > 1.4 && this.hero.sprite.y < enemyCenterY - 2) {
        // Stomp defeat!
        enemy.destroyed = true;
        this.spawnVfx('fx_impact', enemy.sprite.x, enemyCenterY);
        enemy.sprite.destroy();
        this.hero.sprite.setVelocityY(-7.2);
        this.runScore += 120;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(enemy.sprite.x, enemyCenterY - 16, '+120', 0xffd02c);
      } else {
        const knockDir = this.hero.sprite.x < enemy.sprite.x ? -4.2 : 4.2;
        const died = this.hero.takeDamage(34, knockDir);
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      }
    });

    // Fall out of skyline canyon check
    if (this.hero.sprite.y > PHYSICS.groundYKill && !this.hero.isDead()) {
      this.webSwinger.detach(this.hero.body, false);
      this.hero.die();
      AudioManager.playSfx('hurt', 0.65);
      this.time.delayedCall(450, () => this.handleLifeLost());
    }

    // Distance & score progression
    const distNow = Math.max(0, (this.hero.sprite.x - this.startX) / PIXELS_PER_METER);
    if (distNow > this.maxDistMeters) {
      this.runScore += (distNow - this.maxDistMeters) * 10;
      this.maxDistMeters = distNow;
    }

    // Time Attack clock check
    let timerText: string | undefined;
    if (this.taDef) {
      const rem = Math.max(0, this.taDef.timeLimitSec - this.elapsedMs / 1000);
      timerText = `${rem.toFixed(1)}S`;
      if (rem <= 0 && !this.ended) {
        this.handleGameOver('TIME EXPIRED!');
      }
    } else if (this.storyDef) {
      timerText = `${Math.floor(this.maxDistMeters)}/${this.storyDef.targetDistance}M`;
    }

    // Smooth camera follow with look-ahead
    const w = this.scale.width;
    const h = this.scale.height;
    const lookAheadX = this.hero.getFacing() * 68 + Phaser.Math.Clamp(this.hero.body.velocity.x * 7, -30, 56);
    const targetCamX = Math.max(0, this.hero.sprite.x + lookAheadX - w * 0.42);
    const targetCamY = Phaser.Math.Clamp(this.hero.sprite.y - h * 0.56, -240, 320);
    cam.scrollX = Phaser.Math.Linear(cam.scrollX, targetCamX, 0.1);
    cam.scrollY = Phaser.Math.Linear(cam.scrollY, targetCamY, 0.085);

    this.parallax.update(cam.scrollX, dtMs);

    this.hud.update({
      health: this.hero.health,
      maxHealth: this.hero.maxHealth,
      lives: this.hero.lives,
      webEnergy: this.hero.webEnergy,
      coins: this.runCoins,
      score: this.runScore,
      distanceMeters: this.maxDistMeters,
      combo: this.swingCombo,
      modeLabel: this.mode === 'endless' ? 'ENDLESS' : undefined,
      timerText,
    });
  }

  private handleLifeLost(): void {
    if (this.ended) return;
    this.hero.lives -= 1;
    if (this.hero.lives > 0) {
      this.hero.respawnAt(this.hero.lastSafePos.x, this.hero.lastSafePos.y);
      this.cameras.main.shake(90, 0.006);
    } else {
      this.handleGameOver('OUT OF LIVES');
    }
  }

  private persistRunStats(): { isNewBest: boolean } {
    const save = loadSave();
    save.coins += this.runCoins;
    save.totalCoins += this.runCoins;
    if (save.totalCoins >= 100) unlockAchievement(save, 'coins_100');

    let isNewBest = false;
    if (this.mode === 'endless') {
      if (Math.round(this.runScore) > save.bestEndlessScore) {
        save.bestEndlessScore = Math.round(this.runScore);
        isNewBest = true;
      }
      if (Math.round(this.maxDistMeters) > save.bestEndlessDist) {
        save.bestEndlessDist = Math.round(this.maxDistMeters);
      }
      if (this.maxDistMeters >= 1000) unlockAchievement(save, 'endless_1000');
    }

    recordHighScore(save, this.mode, this.runScore, this.maxDistMeters);
    writeSave(save);
    return { isNewBest };
  }

  private handleGameOver(reason: string): void {
    if (this.ended) return;
    this.ended = true;
    this.matter.world.pause();
    this.touch.setEnabled(false);
    AudioManager.playSfx('gameover', 0.6);
    const { isNewBest } = this.persistRunStats();
    const save = loadSave();

    this.closeOverlay();
    const w = this.scale.width;
    const h = this.scale.height;
    const cy = Math.round(h / 2);
    const cont = this.add.container(0, 0).setScrollFactor(0).setDepth(120);
    const bg = placeCoverBackdrop(this, 'menu_gameover_bg').setAlpha(0.94).setScrollFactor(0).setInteractive();
    const panel = this.add.image(w / 2, cy, 'ctrl_menuPanel').setScale(1.24, 2.35).setScrollFactor(0);

    const title = this.add.bitmapText(w / 2, cy - 122, 'font_big', 'GAME OVER').setOrigin(0.5).setScale(1.2).setTint(0xff6b6b).setScrollFactor(0);
    const sub = this.add.bitmapText(w / 2, cy - 92, 'font', reason).setOrigin(0.5).setTint(0x9ae8f6).setScrollFactor(0);

    const stats = [
      `FINAL SCORE: ${Math.round(this.runScore)}`,
      `DISTANCE: ${Math.round(this.maxDistMeters)}M`,
      `COINS COLLECTED: ${this.runCoins}`,
      `BEST SCORE: ${save.bestEndlessScore}${isNewBest ? ' (NEW!)' : ''}`,
    ];
    const statNodes = stats.map((line, i) =>
      this.add.bitmapText(w / 2, cy - 52 + i * 24, 'font', line).setOrigin(0.5).setScale(1.1).setScrollFactor(0),
    );

    const retry = createPixelButton(
      this,
      w / 2,
      cy + 72,
      'PLAY AGAIN',
      () => this.scene.restart({ mode: this.mode, levelId: this.storyDef?.id, routeId: this.taDef?.id }),
      { scaleX: 1.05, scaleY: 0.85, tint: 0xffd27a, scrollFactor: 0 },
    );
    const menu = createPixelButton(
      this,
      w / 2,
      cy + 122,
      'MAIN MENU',
      () => this.scene.start('MenuScene'),
      { scaleX: 1.05, scaleY: 0.85, scrollFactor: 0 },
    );

    cont.add([bg, panel, title, sub, ...statNodes, retry, menu]);
    this.overlayContainer = cont;
  }

  private handleVictory(): void {
    if (this.ended) return;
    this.ended = true;
    this.matter.world.pause();
    this.touch.setEnabled(false);
    AudioManager.playSfx('win', 0.65);

    const save = loadSave();
    let stars = 3;
    let headline = 'MISSION COMPLETE!';
    let detail = `SCORE: ${Math.round(this.runScore)}`;

    if (this.storyDef) {
      stars = this.hero.lives >= 3 ? 3 : this.hero.lives === 2 ? 2 : 1;
      save.storyStars[this.storyDef.id] = Math.max(save.storyStars[this.storyDef.id] ?? 0, stars);
      save.storyBestScore[this.storyDef.id] = Math.max(
        save.storyBestScore[this.storyDef.id] ?? 0,
        Math.round(this.runScore),
      );
      if (this.storyDef.id >= save.unlockedStoryLevel && this.storyDef.id < STORY_LEVELS.length) {
        save.unlockedStoryLevel = this.storyDef.id + 1;
      }
      if (this.storyDef.id >= 5) unlockAchievement(save, 'story_5');
      if (this.storyDef.id >= 10) unlockAchievement(save, 'story_10');
      headline = `LEVEL ${this.storyDef.id} CLEAR!`;
      detail = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  SCORE: ${Math.round(this.runScore)}`;
    } else if (this.taDef) {
      const sec = this.elapsedMs / 1000;
      const prev = save.timeAttackBestMs[this.taDef.id];
      if (!prev || this.elapsedMs < prev) save.timeAttackBestMs[this.taDef.id] = Math.round(this.elapsedMs);
      const medal = sec <= this.taDef.goldSec ? 'GOLD' : sec <= this.taDef.silverSec ? 'SILVER' : 'BRONZE';
      if (medal === 'GOLD') unlockAchievement(save, 'ta_gold');
      headline = `${medal} MEDAL!`;
      detail = `TIME: ${sec.toFixed(2)}S`;
    }
    writeSave(save);
    this.persistRunStats();

    this.closeOverlay();
    const w = this.scale.width;
    const h = this.scale.height;
    const cy = Math.round(h / 2);
    const cont = this.add.container(0, 0).setScrollFactor(0).setDepth(120);
    const dim = this.add.rectangle(0, 0, w, h, 0x081020, 0.72).setOrigin(0, 0).setScrollFactor(0).setInteractive();
    const panel = this.add.image(w / 2, cy, 'ctrl_menuPanel').setScale(1.24, 2.2).setScrollFactor(0);
    const title = this.add.bitmapText(w / 2, cy - 108, 'font_big', headline).setOrigin(0.5).setScale(1.05).setTint(0xffd02c).setScrollFactor(0);
    const detTxt = this.add.bitmapText(w / 2, cy - 64, 'font', detail).setOrigin(0.5).setScale(1.15).setScrollFactor(0);
    const coinTxt = this.add.bitmapText(w / 2, cy - 34, 'font', `COINS: +${this.runCoins}`).setOrigin(0.5).setTint(0x9ae8f6).setScrollFactor(0);

    const nodes: Phaser.GameObjects.GameObject[] = [dim, panel, title, detTxt, coinTxt];
    if (this.storyDef && this.storyDef.id < STORY_LEVELS.length) {
      const nextId = this.storyDef.id + 1;
      nodes.push(
        createPixelButton(
          this,
          w / 2,
          cy + 34,
          'NEXT LEVEL',
          () => this.scene.restart({ mode: 'story', levelId: nextId }),
          { scaleX: 1.05, scaleY: 0.85, tint: 0x68ff9a, scrollFactor: 0 },
        ),
      );
    } else {
      nodes.push(
        createPixelButton(
          this,
          w / 2,
          cy + 34,
          'PLAY AGAIN',
          () => this.scene.restart({ mode: this.mode, levelId: this.storyDef?.id, routeId: this.taDef?.id }),
          { scaleX: 1.05, scaleY: 0.85, tint: 0xffd27a, scrollFactor: 0 },
        ),
      );
    }
    nodes.push(
      createPixelButton(this, w / 2, cy + 84, 'MAIN MENU', () => this.scene.start('MenuScene'), {
        scaleX: 1.05,
        scaleY: 0.85,
        scrollFactor: 0,
      }),
    );

    cont.add(nodes);
    this.overlayContainer = cont;
  }

  openPause(refresh = false): void {
    if ((this.paused && !refresh) || this.ended) return;
    this.paused = true;
    this.matter.world.pause();
    this.touch.setEnabled(false);

    this.closeOverlay(true);
    const save = loadSave();
    const w = this.scale.width;
    const h = this.scale.height;
    const cy = Math.round(h / 2);
    const cont = this.add.container(0, 0).setScrollFactor(0).setDepth(120);
    const dim = this.add.rectangle(0, 0, w, h, 0x060c18, 0.72).setOrigin(0, 0).setScrollFactor(0).setInteractive();
    const panel = this.add.image(w / 2, cy, 'ctrl_menuPanel').setScale(1.2, 2.3).setScrollFactor(0);
    const title = this.add.bitmapText(w / 2, cy - 114, 'font_big', 'PAUSED').setOrigin(0.5).setScale(1.1).setScrollFactor(0);

    const resumeBtn = createPixelButton(this, w / 2, cy - 64, 'RESUME', () => this.closeOverlay(), {
      scaleX: 1.05,
      scaleY: 0.82,
      tint: 0x68ff9a,
      scrollFactor: 0,
    });
    const restartBtn = createPixelButton(
      this,
      w / 2,
      cy - 18,
      'RESTART',
      () => {
        this.closeOverlay();
        this.scene.restart({ mode: this.mode, levelId: this.storyDef?.id, routeId: this.taDef?.id });
      },
      { scaleX: 1.05, scaleY: 0.82, scrollFactor: 0 },
    );
    const ctrlBtn = createPixelButton(
      this,
      w / 2,
      cy + 28,
      `CTRL: ${save.settings.controlMode.toUpperCase()}`,
      () => {
        const s = loadSave();
        s.settings.controlMode = s.settings.controlMode === 'buttons' ? 'onetouch' : 'buttons';
        writeSave(s);
        this.touch.setMode(s.settings.controlMode);
        this.openPause(true);
      },
      { scaleX: 1.05, scaleY: 0.82, tint: 0x9ae8f6, scrollFactor: 0 },
    );
    const audioBtn = createPixelButton(
      this,
      w / 2,
      cy + 74,
      `AUDIO: ${save.settings.music ? 'ON' : 'OFF'}`,
      () => {
        const s = loadSave();
        const next = !s.settings.music;
        s.settings.music = next;
        s.settings.sfx = next;
        writeSave(s);
        AudioManager.syncBgm();
        this.openPause(true);
      },
      { scaleX: 1.05, scaleY: 0.82, scrollFactor: 0 },
    );
    const menuBtn = createPixelButton(
      this,
      w / 2,
      cy + 120,
      'MAIN MENU',
      () => this.scene.start('MenuScene'),
      { scaleX: 1.05, scaleY: 0.82, tint: 0xff8a8a, scrollFactor: 0 },
    );

    cont.add([dim, panel, title, resumeBtn, restartBtn, ctrlBtn, audioBtn, menuBtn]);
    this.overlayContainer = cont;
  }

  private closeOverlay(keepPaused = false): void {
    if (this.overlayContainer) {
      this.overlayContainer.destroy(true);
      this.overlayContainer = null;
    }
    if (!keepPaused && this.paused && !this.ended) {
      this.paused = false;
      this.matter.world.resume();
      this.touch.setEnabled(true);
    }
  }

  private spawnVfx(animKey: string, x: number, y: number): void {
    const texKey = animKey.startsWith('fx_coin') || animKey.startsWith('fx_impact') || animKey.startsWith('fx_damage') || animKey.startsWith('fx_checkpoint')
      ? 'vfx_arcade'
      : 'vfx_movement';
    let s = this.vfxPool.find((item) => !item.active);
    if (!s) {
      s = this.add.sprite(x, y, texKey, 0).setDepth(24);
      s.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        s?.setActive(false).setVisible(false);
      });
      this.vfxPool.push(s);
    }
    s.setTexture(texKey, 0).setPosition(x, y).setActive(true).setVisible(true);
    s.play(animKey);
  }

  private showFloatingText(x: number, y: number, text: string, tint: number): void {
    const txt = this.add.bitmapText(x, y, 'font', text).setOrigin(0.5).setTint(tint).setDepth(40);
    this.tweens.add({
      targets: txt,
      y: y - 24,
      alpha: 0,
      duration: 750,
      onComplete: () => txt.destroy(),
    });
  }

  private onScaleResize(gameSize: Phaser.Structs.Size): void {
    this.parallax?.resize(gameSize.width, gameSize.height);
    this.touch?.refreshLayout();
  }

  private cleanup(): void {
    this.scale.off('resize', this.onScaleResize, this);
    setPlatformCallbacks({});
    this.webSwinger?.destroy();
    this.cityGen?.destroy();
    this.enemyMgr?.clearAll();
    this.parallax?.destroy();
    this.touch?.destroy();
    this.hud?.destroy();
    this.vfxPool.forEach((s) => s.destroy());
    this.vfxPool = [];
  }
}
