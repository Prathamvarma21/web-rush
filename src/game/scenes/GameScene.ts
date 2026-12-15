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
import { getMissionConfig } from '../config/missionConfig';
import { ensureMissionAnimations, unloadUnusedMissionAssets } from '../systems/MissionAssetLoader';
import { preloadHeroAssets } from '../systems/HeroAssetLoader';
import { HeroAbilitySystem } from '../systems/HeroAbilitySystem';
import { Mission02Downtown } from '../missions/Mission02Downtown';
import { Mission03Skyline } from '../missions/Mission03Skyline';
import { Mission04Construction } from '../missions/Mission04Construction';
import { M05_PIXELS_PER_METER, Mission05HighRise } from '../missions/Mission05HighRise';
import { Mission06Midnight } from '../missions/Mission06Midnight';
import { Mission07Industrial } from '../missions/Mission07Industrial';
import { Mission08Stormy } from '../missions/Mission08Stormy';
import { Mission09FinalSwing } from '../missions/Mission09FinalSwing';
import { Mission10Guardian } from '../missions/Mission10Guardian';
import { loadSave, recordHighScore, unlockAchievement, writeSave } from '../../storage/saveData';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';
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
  heroId?: string;
  training?: boolean;
}

const PIXELS_PER_METER = 24;

export class GameScene extends Phaser.Scene {
  private mode: GameMode = 'endless';
  private storyDef: StoryLevelDef | null = null;
  private taDef: TimeAttackRouteDef | null = null;

  private hero!: Hero;
  private webSwinger!: WebSwinger;
  private abilitySys!: HeroAbilitySystem;
  private enemyMgr!: EnemyManager;
  private activeHeroId = 'crimson';
  private trainingMode = false;
  private cityGen: CityGenerator | null = null;
  private mission02: Mission02Downtown | null = null;
  private mission03: Mission03Skyline | null = null;
  private mission04: Mission04Construction | null = null;
  private mission05: Mission05HighRise | null = null;
  private mission06: Mission06Midnight | null = null;
  private mission07: Mission07Industrial | null = null;
  private mission08: Mission08Stormy | null = null;
  private mission09: Mission09FinalSwing | null = null;
  private mission10: Mission10Guardian | null = null;
  private parallax: ParallaxBackdrop | null = null;
  private touch!: TouchControls;
  private hud!: HudOverlay;

  private overlayContainer: Phaser.GameObjects.Container | null = null;
  private paused = false;
  private ended = false;
  private startX = 0;
  private startY = 0;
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
    this.trainingMode = Boolean(data?.training);
    this.activeHeroId = data?.heroId ?? loadSave().selectedHero;
    this.storyDef =
      this.mode === 'story'
        ? (STORY_LEVELS.find((l) => l.id === (data?.levelId ?? 1)) ?? STORY_LEVELS[0])
        : null;
    this.taDef =
      this.mode === 'timeattack'
        ? (TIME_ATTACK_ROUTES.find((r) => r.id === data?.routeId) ?? TIME_ATTACK_ROUTES[0])
        : null;
  }

  preload(): void {
    preloadHeroAssets(this, this.activeHeroId);
    const levelId = this.storyDef?.id ?? null;
    unloadUnusedMissionAssets(this, levelId);
    const cfg = levelId ? getMissionConfig(levelId) : undefined;
    if (!cfg) return;
    for (const spec of cfg.assets) {
      if (this.textures.exists(spec.key)) continue;
      if (spec.frameWidth && spec.frameHeight) {
        this.load.spritesheet(spec.key, spec.path, {
          frameWidth: spec.frameWidth,
          frameHeight: spec.frameHeight,
        });
      } else {
        this.load.image(spec.key, spec.path);
      }
    }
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

    this.enemyMgr = new EnemyManager(this);
    this.cityGen = null;
    this.mission02 = null;
    this.mission03 = null;
    this.mission04 = null;
    this.mission05 = null;
    this.mission06 = null;
    this.mission07 = null;
    this.mission08 = null;
    this.mission09 = null;
    this.mission10 = null;
    this.parallax = null;

    if (
      this.storyDef?.id === 2 ||
      this.storyDef?.id === 3 ||
      this.storyDef?.id === 4 ||
      this.storyDef?.id === 5 ||
      this.storyDef?.id === 6 ||
      this.storyDef?.id === 7 ||
      this.storyDef?.id === 8 ||
      this.storyDef?.id === 9 ||
      this.storyDef?.id === 10
    ) {
      const mId = this.storyDef.id;
      const cfg = getMissionConfig(mId);
      if (cfg) {
        for (const spec of cfg.assets) {
          if (this.textures.exists(spec.key)) {
            this.textures.get(spec.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
          }
        }
      }
      if (mId === 2) {
        if (this.textures.exists('m02_rooftop_enemy') && !this.anims.exists('m02_rooftop_enemy_walk')) {
          this.anims.create({
            key: 'm02_rooftop_enemy_walk',
            frames: this.anims.generateFrameNumbers('m02_rooftop_enemy', { start: 0, end: 5 }),
            frameRate: 9,
            repeat: -1,
          });
        }
        this.mission02 = new Mission02Downtown(this);
      } else if (mId === 3) {
        if (this.textures.exists('m03_drone_idle') && !this.anims.exists('m03_drone_idle_anim')) {
          this.anims.create({
            key: 'm03_drone_idle_anim',
            frames: this.anims.generateFrameNumbers('m03_drone_idle', { start: 0, end: 5 }),
            frameRate: 10,
            repeat: -1,
          });
        }
        if (this.textures.exists('m03_drone_attack') && !this.anims.exists('m03_drone_attack_anim')) {
          this.anims.create({
            key: 'm03_drone_attack_anim',
            frames: this.anims.generateFrameNumbers('m03_drone_attack', { start: 0, end: 5 }),
            frameRate: 12,
            repeat: 0,
          });
        }
        if (this.textures.exists('m03_wind_effect') && !this.anims.exists('m03_wind_streak')) {
          this.anims.create({
            key: 'm03_wind_streak',
            frames: this.anims.generateFrameNumbers('m03_wind_effect', { start: 0, end: 3 }),
            frameRate: 10,
            repeat: -1,
          });
        }
        this.mission03 = new Mission03Skyline(this);
      } else if (mId === 4) {
        if (this.textures.exists('m04_collapse_platform') && !this.anims.exists('m04_collapse_anim')) {
          this.anims.create({
            key: 'm04_collapse_anim',
            frames: this.anims.generateFrameNumbers('m04_collapse_platform', { start: 0, end: 7 }),
            frameRate: 10,
            repeat: 0,
          });
        }
        if (this.textures.exists('m04_dust_effect') && !this.anims.exists('m04_dust_burst')) {
          this.anims.create({
            key: 'm04_dust_burst',
            frames: this.anims.generateFrameNumbers('m04_dust_effect', { start: 0, end: 7 }),
            frameRate: 14,
            repeat: 0,
          });
        }
        this.mission04 = new Mission04Construction(this);
      } else if (mId === 5) {
        if (this.textures.exists('m05_cracked_ledge') && !this.anims.exists('m05_crack_anim')) {
          this.anims.create({
            key: 'm05_crack_anim',
            frames: this.anims.generateFrameNumbers('m05_cracked_ledge', { start: 0, end: 5 }),
            frameRate: 10,
            repeat: 0,
          });
        }
        this.mission05 = new Mission05HighRise(this);
      } else if (mId === 6) {
        if (this.textures.exists('m06_patrol_drone') && !this.anims.exists('m06_drone_fly')) {
          this.anims.create({
            key: 'm06_drone_fly',
            frames: this.anims.generateFrameNumbers('m06_patrol_drone', { start: 0, end: 5 }),
            frameRate: 10,
            repeat: -1,
          });
        }
        if (this.textures.exists('m06_alarm_unit') && !this.anims.exists('m06_alarm_flash')) {
          this.anims.create({
            key: 'm06_alarm_flash',
            frames: this.anims.generateFrameNumbers('m06_alarm_unit', { start: 0, end: 3 }),
            frameRate: 10,
            repeat: -1,
          });
        }
        this.mission06 = new Mission06Midnight(this);
      } else if (mId === 7) {
        ensureMissionAnimations(this, 7);
        this.mission07 = new Mission07Industrial(this);
      } else if (mId === 8) {
        ensureMissionAnimations(this, 8);
        this.mission08 = new Mission08Stormy(this, save.settings.reducedFlash);
      } else if (mId === 9) {
        ensureMissionAnimations(this, 9);
        this.mission09 = new Mission09FinalSwing(this);
      } else if (mId === 10) {
        ensureMissionAnimations(this, 10);
        this.mission10 = new Mission10Guardian(this);
      }
    } else {
      this.parallax = new ParallaxBackdrop(this, theme, save.settings.quality === 'high');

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
    }

    const spawn = (this.mission02 ?? this.mission03 ?? this.mission04 ?? this.mission05 ?? this.mission06 ?? this.mission07 ?? this.mission08 ?? this.mission09 ?? this.mission10 ?? this.cityGen)!.getStartingHeroPos();
    this.startX = spawn.x;
    this.startY = spawn.y;
    this.hero = new Hero(this, spawn.x, spawn.y, save.selectedSkin, this.activeHeroId);
    this.webSwinger = new WebSwinger(this);
    this.abilitySys = new HeroAbilitySystem(this);

    this.touch = new TouchControls(
      this,
      save.settings.controlMode,
      () => {
        if (!this.ended) {
          if (this.paused) this.closeOverlay();
          else this.openPause();
        }
      },
      this.activeHeroId,
    );

    this.hud = new HudOverlay(
      this,
      () => {
        if (!this.ended && !this.paused) this.openPause();
      },
      this.activeHeroId,
    );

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

    const activeWorld = (this.mission02 ?? this.mission03 ?? this.mission04 ?? this.mission05 ?? this.mission06 ?? this.mission07 ?? this.mission08 ?? this.mission09 ?? this.mission10 ?? this.cityGen)!;

    // Contextual hero movement ability, primary attack & special ability
    const prevAttached = this.webSwinger.isAttached();
    this.abilitySys.update(dtMs, this.hero, this.webSwinger, activeWorld.getAnchors(), input);
    this.touch.setSpecialCooldownPct(this.abilitySys.getSpecialCooldownPct(this.hero));

    if (!prevAttached && this.webSwinger.isAttached()) {
      this.swingCombo++;
      this.runScore += 15 * Math.min(8, this.swingCombo);
      const anchor = this.webSwinger.getAnchor();
      if (anchor) this.spawnVfx('fx_web_hit', anchor.x, anchor.y);
      const curSave = loadSave();
      unlockAchievement(curSave, 'first_swing');
      if (this.swingCombo >= 5) unlockAchievement(curSave, 'combo_5');
    }

    for (const hit of this.abilitySys.getActiveHitboxes()) {
      const struck = this.enemyMgr.hitAt(hit.x, hit.y, hit.radius);
      if (struck) {
        hit.consume();
        this.spawnVfx('fx_impact', struck.x, struck.y);
        this.runScore += 100;
        this.showFloatingText(struck.x, struck.y - 16, '+100', 0x56d9f5);
      }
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
    activeWorld.ensureGeneratedUntil(this.hero.sprite.x + 1200);
    activeWorld.pruneBehind(cam.scrollX - 520);

    // Collectibles, checkpoints & goal detection
    activeWorld.checkCollectiblesAndProgress(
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

    // Fall out of skyline canyon check (vertical mission uses camera-relative recovery window)
    const fallLimitY = this.mission05 ? this.cameras.main.scrollY + this.scale.height + 220 : PHYSICS.groundYKill;
    if (this.hero.sprite.y > fallLimitY && !this.hero.isDead()) {
      this.webSwinger.detach(this.hero.body, false);
      this.hero.die();
      AudioManager.playSfx('hurt', 0.65);
      this.time.delayedCall(450, () => this.handleLifeLost());
    }

    // Distance & score progression (Mission 05 measures vertical height)
    const distNow = this.mission05
      ? Math.max(0, (this.startY - this.hero.sprite.y) / M05_PIXELS_PER_METER)
      : Math.max(0, (this.hero.sprite.x - this.startX) / PIXELS_PER_METER);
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
      timerText = this.mission05
        ? `H:${Math.floor(this.maxDistMeters)}/${this.storyDef.targetDistance}M`
        : `${Math.floor(this.maxDistMeters)}/${this.storyDef.targetDistance}M`;
    }

    // Smooth camera follow with dedicated vertical tracking for Mission 05
    const w = this.scale.width;
    const h = this.scale.height;
    if (this.mission05) {
      cam.scrollX = 0;
      const targetCamY = this.hero.sprite.y - h * 0.62;
      cam.scrollY = Phaser.Math.Linear(cam.scrollY, targetCamY, 0.1);
    } else {
      const lookAheadX = this.hero.getFacing() * 68 + Phaser.Math.Clamp(this.hero.body.velocity.x * 7, -30, 56);
      const targetCamX = Math.max(0, this.hero.sprite.x + lookAheadX - w * 0.42);
      const targetCamY = Phaser.Math.Clamp(this.hero.sprite.y - h * 0.56, -240, 320);
      cam.scrollX = Phaser.Math.Linear(cam.scrollX, targetCamX, 0.1);
      cam.scrollY = Phaser.Math.Linear(cam.scrollY, targetCamY, 0.085);
    }

    this.parallax?.update(cam.scrollX, dtMs);
    this.mission02?.update(
      dtMs,
      cam.scrollX,
      this.hero,
      (bx, by) => {
        this.spawnVfx('fx_impact', bx, by);
        this.runScore += 120;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(bx, by - 16, '+120', 0xffd02c);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission07?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 150;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+150', 0xfbbf24);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission03?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      isSwinging,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 140;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+140', 0x4ef6ff);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission07?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 150;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+150', 0xfbbf24);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission04?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission07?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 150;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+150', 0xfbbf24);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission05?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollY,
      this.hero,
      this.maxDistMeters,
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission07?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 150;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+150', 0xfbbf24);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission06?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 150;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+150', 0x38f2ff);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission09?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 180;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+180', 0x4af0ff);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(160, 0.014);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission10?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      isSwinging,
      (dx, dy, pts) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += pts;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, `+${pts}`, 0x4af4ff);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
      () => this.handleVictory(),
    );
    if (this.mission10?.isArenaLocked()) {
      const b = this.mission10.getArenaBounds();
      const maxScroll = Math.max(b.minX, b.maxX - this.scale.width);
      cam.scrollX = Phaser.Math.Clamp(cam.scrollX, b.minX, maxScroll);
    }
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission07?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      (dx, dy) => {
        this.spawnVfx('fx_impact', dx, dy);
        this.runScore += 150;
        AudioManager.playSfx('land', 0.6);
        this.showFloatingText(dx, dy - 16, '+150', 0xfbbf24);
      },
      (died) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        cam.shake(150, 0.012);
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );
    this.mission08?.update(
      dtMs,
      this.elapsedMs / 1000,
      cam.scrollX,
      this.hero,
      this.webSwinger.getAnchor(),
      () => {
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, true);
      },
      (died, strongShake) => {
        this.spawnVfx('fx_damage', this.hero.sprite.x, this.hero.sprite.y);
        if (!save.settings.reducedShake) {
          cam.shake(strongShake ? 190 : 120, strongShake ? 0.015 : 0.009);
        }
        if (this.webSwinger.isAttached()) this.webSwinger.detach(this.hero.body, false);
        if (died) {
          this.time.delayedCall(650, () => this.handleLifeLost());
        }
      },
    );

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
    if (this.trainingMode) {
      this.hero.lives = 3;
      this.hero.respawnAt(this.hero.lastSafePos.x, this.hero.lastSafePos.y);
      return;
    }
    this.hero.lives -= 1;
    if (this.hero.lives > 0) {
      this.hero.respawnAt(this.hero.lastSafePos.x, this.hero.lastSafePos.y);
      this.mission09?.onRespawnResetDanger();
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
    } else if (this.storyDef) {
      save.storyBestScore[this.storyDef.id] = Math.max(
        save.storyBestScore[this.storyDef.id] ?? 0,
        Math.round(this.runScore),
      );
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
      { scaleX: 1.05, scaleY: 0.85, tint: 0xffd27a, scrollFactor: 0, depth: 125 },
    );
    const menu = createPixelButton(
      this,
      w / 2,
      cy + 122,
      'MAIN MENU',
      () => this.scene.start('MenuScene'),
      { scaleX: 1.05, scaleY: 0.85, scrollFactor: 0, depth: 125 },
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
      if (this.storyDef.id >= 10) {
        unlockAchievement(save, 'story_10');
        unlockAchievement(save, 'city_guardian');
      }
      if (this.storyDef.id === 10) {
        headline = 'CITY SAVED!';
        detail = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  ${(this.elapsedMs / 1000).toFixed(1)}S  SCORE: ${Math.round(this.runScore)}`;
      } else {
        headline = `LEVEL ${this.storyDef.id} CLEAR!`;
        detail = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  SCORE: ${Math.round(this.runScore)}`;
      }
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
    const subLabel =
      this.storyDef?.id === 10
        ? 'STORY: 10/10  BADGE: CITY GUARDIAN'
        : `COINS: +${this.runCoins}`;
    const coinTxt = this.add.bitmapText(w / 2, cy - 34, 'font', subLabel).setOrigin(0.5).setTint(0x9ae8f6).setScrollFactor(0);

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
    this.mission02?.resize(gameSize.width, gameSize.height);
    this.mission03?.resize(gameSize.width, gameSize.height);
    this.mission04?.resize(gameSize.width, gameSize.height);
    this.mission05?.resize(gameSize.width, gameSize.height);
    this.mission06?.resize(gameSize.width, gameSize.height);
    this.mission07?.resize(gameSize.width, gameSize.height);
    this.mission08?.resize(gameSize.width, gameSize.height);
    this.mission09?.resize(gameSize.width, gameSize.height);
    this.mission10?.resize(gameSize.width, gameSize.height);
    this.hud?.refreshLayout();
    this.touch?.refreshLayout();
  }

  private cleanup(): void {
    this.cameras.main?.setZoom(1);
    this.scale.off('resize', this.onScaleResize, this);
    setPlatformCallbacks({});
    if (this.overlayContainer) {
      this.overlayContainer.destroy(true);
      this.overlayContainer = null;
    }
    this.webSwinger?.destroy();
    this.abilitySys?.destroy();
    this.cityGen?.destroy();
    this.mission02?.destroy();
    this.mission03?.destroy();
    this.mission04?.destroy();
    this.mission05?.destroy();
    this.mission06?.destroy();
    this.mission07?.destroy();
    this.mission08?.destroy();
    this.mission09?.destroy();
    this.mission10?.destroy();
    this.enemyMgr?.clearAll();
    this.parallax?.destroy();
    this.touch?.destroy();
    this.hud?.destroy();
    this.vfxPool.forEach((s) => s.destroy());
    this.vfxPool = [];
  }
}
