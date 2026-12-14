import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface MovingEnergyPlatform {
  sprite: Phaser.GameObjects.Image;
  body: MatterJS.BodyType;
  originX: number;
  originY: number;
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
}

interface LaserBarrier {
  emitter: Phaser.GameObjects.Image;
  beam: Phaser.GameObjects.Rectangle;
  x: number;
  topY: number;
  bottomY: number;
  cycleSec: number;
  phase: number;
  active: boolean;
}

interface EliteDrone {
  sprite: Phaser.GameObjects.Sprite;
  originX: number;
  originY: number;
  spanX: number;
  speed: number;
  dir: 1 | -1;
  destroyed: boolean;
}

interface MechArm {
  arm: Phaser.GameObjects.Image;
  claw: Phaser.GameObjects.Image;
  pivotX: number;
  pivotY: number;
  length: number;
  speed: number;
  phase: number;
  clawX: number;
  clawY: number;
}

interface Projectile {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  active: boolean;
}

interface ArenaPlatform {
  sprite: Phaser.GameObjects.Image;
  body: MatterJS.BodyType;
  x: number;
  y: number;
  w: number;
  collapsed: boolean;
  timer: number;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 2500;
const LAB_START_X = 120 + 1100 * PIXELS_PER_METER;
const ARENA_START_X = 120 + TARGET_METERS * PIXELS_PER_METER;
const ARENA_WIDTH = 640;

type BossState = 'idle' | 'walk' | 'charge' | 'slam' | 'fire' | 'stunned' | 'damage' | 'phase_two' | 'defeat';

/**
 * Mission 10: CITY GUARDIAN (2500m + 3-Phase Mechanical Guardian Boss)
 * - Section A (0–1100m): Fortress exterior (laser barriers, moving energy platforms, elite drones)
 * - Section B (1100–2500m): Futuristic laboratory interior (ceiling anchors, energy cores, mechanical arms, turrets)
 * - Section C (2500m+): Locked rooftop boss arena with 3-phase Guardian Boss & CITY SAVED sunrise victory
 */
export class Mission10Guardian {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly bgNear: Phaser.GameObjects.TileSprite;
  private readonly labBg: Phaser.GameObjects.TileSprite;
  private readonly arenaBg: Phaser.GameObjects.TileSprite;
  private readonly victoryBg: Phaser.GameObjects.TileSprite;

  private readonly bossBarBg: Phaser.GameObjects.Rectangle;
  private readonly bossBarFill: Phaser.GameObjects.Rectangle;
  private readonly bossLabel: Phaser.GameObjects.BitmapText;

  private readonly anchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];

  private readonly movingPlatforms: MovingEnergyPlatform[] = [];
  private readonly lasers: LaserBarrier[] = [];
  private readonly drones: EliteDrone[] = [];
  private readonly mechArms: MechArm[] = [];
  private readonly projectiles: Projectile[] = [];
  private readonly arenaPlatforms: ArenaPlatform[] = [];

  private bossSprite!: Phaser.GameObjects.Sprite;
  private bossShield!: Phaser.GameObjects.Sprite;
  private bossX = ARENA_START_X + 490;
  private bossY = 356;
  private bossHp = 100;
  private readonly bossMaxHp = 100;
  private bossPhase: 1 | 2 | 3 = 1;
  private bossState: BossState = 'idle';
  private bossTimer = 1.2;
  private bossDir: -1 | 1 = -1;
  private bossHitCooldown = 0;

  private arenaLocked = false;
  private bossDefeated = false;
  private victoryTriggered = false;
  private labAlpha = 0;
  private arenaAlpha = 0;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm10_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-42);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm10_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm10_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm10_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

    this.labBg = scene.add
      .tileSprite(0, 0, w, h, 'm10_laboratory_bg')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-8)
      .setAlpha(0)
      .setVisible(false);
    this.labBg.tileScaleY = h / 512;

    this.arenaBg = scene.add
      .tileSprite(0, 0, w, h, 'm10_boss_arena_bg')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-7)
      .setAlpha(0)
      .setVisible(false);
    this.arenaBg.tileScaleY = h / 512;

    this.victoryBg = scene.add
      .tileSprite(0, 0, w, h, 'm10_victory_bg')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-5)
      .setAlpha(0)
      .setVisible(false);
    this.victoryBg.tileScaleY = h / 512;

    // Boss Health Bar (shown when entering Boss Arena)
    this.bossBarBg = scene.add
      .rectangle(w * 0.5, 72, 160, 12, 0x0f142a, 0.9)
      .setStrokeStyle(1, 0x4af4ff)
      .setScrollFactor(0)
      .setDepth(96)
      .setVisible(false);
    this.bossBarFill = scene.add
      .rectangle(w * 0.5 - 78, 72, 156, 8, 0xe6243c)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(97)
      .setVisible(false);
    this.bossLabel = scene.add
      .bitmapText(w * 0.5, 58, 'font', 'CITY GUARDIAN')
      .setOrigin(0.5)
      .setScale(0.7)
      .setTint(0x4af4ff)
      .setScrollFactor(0)
      .setDepth(97)
      .setVisible(false);

    for (let i = 0; i < 8; i++) {
      const sp = scene.add.image(-200, -200, 'm10_energy_projectile').setDepth(9).setVisible(false);
      this.projectiles.push({ sprite: sp, vx: 0, vy: 0, active: false });
    }

    this.buildCourse();
    this.buildBossArena();
  }

  getStartingHeroPos(): { x: number; y: number } {
    return { x: this.startX, y: 390 };
  }

  getAnchors(): readonly WebAnchor[] {
    return this.anchors;
  }

  isArenaLocked(): boolean {
    return this.arenaLocked;
  }

  getArenaBounds(): { minX: number; maxX: number } {
    return { minX: ARENA_START_X, maxX: ARENA_START_X + ARENA_WIDTH };
  }

  ensureGeneratedUntil(_targetX: number): void {}
  pruneBehind(_minX: number): void {}

  resize(w: number, h: number): void {
    this.sky.setSize(w, h);
    this.sky.tileScaleY = h / 1024;
    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);
    this.bgFar.setPosition(0, h - farH).setSize(w, farH);
    this.bgFar.tileScaleY = farH / 512;
    this.bgMid.setPosition(0, h - midH).setSize(w, midH);
    this.bgMid.tileScaleY = midH / 512;
    this.bgNear.setPosition(0, h - nearH).setSize(w, nearH);
    this.bgNear.tileScaleY = nearH / 512;
    this.labBg.setSize(w, h);
    this.labBg.tileScaleY = h / 512;
    this.arenaBg.setSize(w, h);
    this.arenaBg.tileScaleY = h / 512;
    this.victoryBg.setSize(w, h);
    this.victoryBg.tileScaleY = h / 512;
    this.bossBarBg.setPosition(w * 0.5, 72);
    this.bossBarFill.setPosition(w * 0.5 - 78, 72);
    this.bossLabel.setPosition(w * 0.5, 58);
  }

  update(
    dtMs: number,
    timeSec: number,
    camScrollX: number,
    hero: {
      sprite: Phaser.Physics.Matter.Sprite;
      body: MatterJS.BodyType;
      isDead: () => boolean;
      isGrounded: () => boolean;
      takeDamage: (amt: number, knockX: number) => boolean;
    },
    isSwinging: boolean,
    onEnemyHit: (x: number, y: number, pts: number) => void,
    onHeroHit: (died: boolean) => void,
    onBossVictory: () => void,
  ): void {
    const dt = dtMs / 1000;
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;

    // Backdrop transitions: Exterior -> Laboratory -> Boss Arena -> Sunrise Victory
    if (hx >= ARENA_START_X - 60) {
      this.arenaLocked = true;
      this.arenaAlpha = Math.min(1, this.arenaAlpha + dt * 3.5);
      this.labAlpha = Math.max(0, this.labAlpha - dt * 3.5);
    } else if (hx >= LAB_START_X - 80) {
      this.labAlpha = Math.min(1, this.labAlpha + dt * 3.5);
    } else {
      this.labAlpha = Math.max(0, this.labAlpha - dt * 3.5);
    }

    this.labBg.setVisible(this.labAlpha > 0.01).setAlpha(this.labAlpha);
    this.labBg.tilePositionX = camScrollX * 0.35;
    this.arenaBg.setVisible(this.arenaAlpha > 0.01 && !this.bossDefeated).setAlpha(this.arenaAlpha);

    const showOutdoor = this.labAlpha < 0.98 && this.arenaAlpha < 0.98;
    const outAlpha = Math.max(0, 1 - Math.max(this.labAlpha, this.arenaAlpha));
    this.sky.setVisible(showOutdoor).setAlpha(outAlpha);
    this.bgFar.setVisible(showOutdoor).setAlpha(outAlpha);
    this.bgMid.setVisible(showOutdoor).setAlpha(outAlpha);
    this.bgNear.setVisible(showOutdoor).setAlpha(outAlpha);
    if (showOutdoor) {
      this.bgFar.tilePositionX = camScrollX * 0.14;
      this.bgMid.tilePositionX = camScrollX * 0.34;
      this.bgNear.tilePositionX = camScrollX * 0.56;
    }

    const MatterBody = (Phaser.Physics.Matter as unknown as {
      Matter: {
        Body: {
          setPosition: (b: MatterJS.BodyType, pos: { x: number; y: number }) => void;
          setVelocity: (b: MatterJS.BodyType, vel: { x: number; y: number }) => void;
        };
      };
    }).Matter.Body;

    // 1. Moving energy platforms
    for (const mp of this.movingPlatforms) {
      const nextX = mp.originX + Math.sin(timeSec * mp.speed + mp.phase) * mp.ampX;
      const nextY = mp.originY + Math.cos(timeSec * mp.speed + mp.phase) * mp.ampY;
      mp.vx = (nextX - mp.sprite.x) / Math.max(0.001, dt);
      mp.vy = (nextY - mp.sprite.y) / Math.max(0.001, dt);
      mp.sprite.setPosition(nextX, nextY);
      MatterBody.setPosition(mp.body, { x: nextX, y: nextY });

      if (!hero.isDead()) {
        const riding =
          Math.abs(hx - nextX) <= mp.w * 0.5 + 8 &&
          hy >= nextY - mp.h * 0.5 - 26 &&
          hy <= nextY - mp.h * 0.5 + 8 &&
          hero.body.velocity.y >= -1;
        if (riding) {
          MatterBody.setPosition(hero.body, {
            x: hero.body.position.x + mp.vx * dt,
            y: hero.body.position.y,
          });
        }
      }
    }

    // 2. Timed laser barriers
    for (const lz of this.lasers) {
      const t = ((timeSec + lz.phase) % lz.cycleSec) / lz.cycleSec;
      lz.active = t < 0.55;
      lz.beam.setVisible(lz.active);
      if (lz.active && !hero.isDead()) {
        if (Math.abs(hx - lz.x) < 14 && hy >= lz.topY && hy <= lz.bottomY) {
          const knock = hx < lz.x ? -5 : 5;
          const died = hero.takeDamage(20, knock);
          onHeroHit(died);
        }
      }
    }

    // 3. Mechanical arms (Section B)
    for (const ma of this.mechArms) {
      const ang = Math.sin(timeSec * ma.speed + ma.phase) * 0.7;
      ma.clawX = ma.pivotX + Math.sin(ang) * ma.length;
      ma.clawY = ma.pivotY + Math.cos(ang) * ma.length;
      ma.arm.setRotation(-ang);
      ma.claw.setPosition(ma.clawX, ma.clawY).setRotation(-ang);
      if (!hero.isDead() && Math.abs(hx - ma.clawX) < 26 && Math.abs(hy - ma.clawY) < 26) {
        const knock = hx < ma.clawX ? -5 : 5;
        const died = hero.takeDamage(22, knock);
        onHeroHit(died);
      }
    }

    // 4. Elite drones
    for (const d of this.drones) {
      if (d.destroyed) continue;
      let nx = d.sprite.x + d.dir * d.speed * dt;
      if (nx > d.originX + d.spanX) {
        nx = d.originX + d.spanX;
        d.dir = -1;
        d.sprite.setFlipX(true);
      } else if (nx < d.originX - d.spanX) {
        nx = d.originX - d.spanX;
        d.dir = 1;
        d.sprite.setFlipX(false);
      }
      d.sprite.setX(nx);
      d.sprite.setY(d.originY + Math.sin(timeSec * 3.5 + d.originX * 0.01) * 10);

      if (!hero.isDead()) {
        const dx = Math.abs(hx - nx);
        const dy = hy - d.sprite.y;
        if (dx < 26 && Math.abs(dy) < 28) {
          if ((dy < -10 && hero.body.velocity.y > 0) || isSwinging) {
            d.destroyed = true;
            d.sprite.setVisible(false);
            MatterBody.setVelocity(hero.body, { x: hero.body.velocity.x, y: -8 });
            onEnemyHit(nx, d.sprite.y, 180);
          } else {
            const knock = hx < nx ? -5 : 5;
            const died = hero.takeDamage(22, knock);
            onHeroHit(died);
          }
        }
      }
    }

    // 5. Projectiles
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      if (p.sprite.x < camScrollX - 120 || p.sprite.x > camScrollX + 1200 || p.sprite.y > 700) {
        p.active = false;
        p.sprite.setVisible(false);
      } else if (!hero.isDead() && Math.abs(hx - p.sprite.x) < 20 && Math.abs(hy - p.sprite.y) < 20) {
        p.active = false;
        p.sprite.setVisible(false);
        const died = hero.takeDamage(20, p.vx < 0 ? -4.5 : 4.5);
        onHeroHit(died);
      }
    }

    // 6. Boss Arena Combat (3 Phases)
    if (this.arenaLocked) {
      this.bossBarBg.setVisible(true);
      this.bossBarFill.setVisible(true);
      this.bossLabel.setVisible(true);
      this.updateBoss(dt, hero, isSwinging, MatterBody, onEnemyHit, onHeroHit, onBossVictory);
    }
  }

  private updateBoss(
    dt: number,
    hero: {
      sprite: Phaser.Physics.Matter.Sprite;
      body: MatterJS.BodyType;
      isDead: () => boolean;
      isGrounded: () => boolean;
      takeDamage: (amt: number, knockX: number) => boolean;
    },
    isSwinging: boolean,
    MatterBody: { setVelocity: (b: MatterJS.BodyType, vel: { x: number; y: number }) => void },
    onEnemyHit: (x: number, y: number, pts: number) => void,
    onHeroHit: (died: boolean) => void,
    onBossVictory: () => void,
  ): void {
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;

    // Keep hero inside arena walls
    if (hx < ARENA_START_X + 20) {
      MatterBody.setVelocity(hero.body, { x: 4, y: hero.body.velocity.y });
    } else if (hx > ARENA_START_X + ARENA_WIDTH - 20) {
      MatterBody.setVelocity(hero.body, { x: -4, y: hero.body.velocity.y });
    }

    if (this.bossDefeated) {
      this.victoryBg.setVisible(true).setAlpha(Math.min(1, this.victoryBg.alpha + dt * 0.9));
      if (!this.victoryTriggered && this.victoryBg.alpha >= 0.95) {
        this.victoryTriggered = true;
        onBossVictory();
      }
      return;
    }

    // Phase 3: temporary collapsing elevated arena platforms
    if (this.bossPhase === 3) {
      for (const ap of this.arenaPlatforms) {
        if (!ap.collapsed) {
          if (
            !hero.isDead() &&
            Math.abs(hx - ap.x) <= ap.w * 0.5 &&
            hy >= ap.y - 32 &&
            hy <= ap.y + 8 &&
            hero.body.velocity.y >= 0
          ) {
            ap.timer += dt;
            ap.sprite.setTint(0xffbe2e);
            if (ap.timer >= 1.1) {
              ap.collapsed = true;
              ap.timer = 2.4;
              ap.sprite.setVisible(false).clearTint();
              ap.body.collisionFilter.mask = 0;
            }
          }
        } else {
          ap.timer -= dt;
          if (ap.timer <= 0) {
            ap.collapsed = false;
            ap.timer = 0;
            ap.sprite.setVisible(true);
            ap.body.collisionFilter.mask = 0xffffffff;
          }
        }
      }
    }

    this.bossHitCooldown = Math.max(0, this.bossHitCooldown - dt);
    this.bossTimer -= dt;

    // State machine
    if (this.bossState === 'idle') {
      if (this.bossTimer <= 0) {
        this.setBossState('walk', 1.6);
      }
    } else if (this.bossState === 'walk') {
      const spd = this.bossPhase === 1 ? 65 : this.bossPhase === 2 ? 95 : 115;
      this.bossX += this.bossDir * spd * dt;
      if (this.bossX < ARENA_START_X + 180) this.bossDir = 1;
      if (this.bossX > ARENA_START_X + ARENA_WIDTH - 90) this.bossDir = -1;
      this.bossSprite.setX(this.bossX);
      if (this.bossTimer <= 0) {
        this.setBossState(this.bossPhase === 1 ? 'charge' : Math.random() < 0.5 ? 'charge' : 'fire', 0.9);
      }
    } else if (this.bossState === 'charge') {
      if (this.bossTimer <= 0) {
        this.setBossState(this.bossPhase === 1 ? 'slam' : 'fire', 0.75);
      }
    } else if (this.bossState === 'slam') {
      if (this.bossTimer <= 0) {
        if (!hero.isDead() && hero.isGrounded() && Math.abs(hx - this.bossX) < 150) {
          const died = hero.takeDamage(22, hx < this.bossX ? -6 : 6);
          onHeroHit(died);
        }
        this.setBossState('stunned', 2.0);
      }
    } else if (this.bossState === 'fire') {
      if (this.bossTimer <= 0) {
        this.fireBossProjectile(hx, hy);
        this.setBossState('stunned', this.bossPhase === 3 ? 1.5 : 1.9);
      }
    } else if (this.bossState === 'stunned' || this.bossState === 'damage' || this.bossState === 'phase_two') {
      if (this.bossTimer <= 0) {
        this.setBossState('walk', 1.5);
      }
    }

    this.bossShield.setPosition(this.bossX, this.bossY).setVisible(this.bossState === 'charge');

    // Player attacking Boss (aerial / web-swinging strike or stomp on chest core)
    if (!hero.isDead() && this.bossHitCooldown <= 0) {
      const dx = Math.abs(hx - this.bossX);
      const dy = Math.abs(hy - (this.bossY - 6));
      if (dx < 58 && dy < 66) {
        const canHit = !hero.isGrounded() || isSwinging || this.bossState === 'stunned';
        if (canHit && this.bossState !== 'charge') {
          this.bossHitCooldown = 0.65;
          const dmg = this.bossState === 'stunned' ? 18 : 14;
          this.bossHp = Math.max(0, this.bossHp - dmg);
          this.bossBarFill.width = Math.max(2, (this.bossHp / this.bossMaxHp) * 156);
          MatterBody.setVelocity(hero.body, { x: hx < this.bossX ? -6.5 : 6.5, y: -8.5 });
          onEnemyHit(this.bossX, this.bossY - 20, 250);

          if (this.bossHp <= 0) {
            this.bossDefeated = true;
            this.setBossState('defeat', 2.5);
            this.bossShield.setVisible(false);
          } else if (this.bossHp <= 30 && this.bossPhase < 3) {
            this.bossPhase = 3;
            this.setBossState('phase_two', 1.1);
            this.spawnBossHelperDrone();
          } else if (this.bossHp <= 65 && this.bossPhase < 2) {
            this.bossPhase = 2;
            this.setBossState('phase_two', 1.1);
            this.spawnBossHelperDrone();
          } else {
            this.setBossState('damage', 0.45);
          }
        } else if (this.bossState !== 'stunned') {
          const died = hero.takeDamage(20, hx < this.bossX ? -5.5 : 5.5);
          onHeroHit(died);
        }
      }
    }
  }

  private setBossState(state: BossState, durationSec: number): void {
    this.bossState = state;
    this.bossTimer = durationSec;
    const animMap: Record<BossState, string> = {
      idle: 'm10_boss_idle_anim',
      walk: 'm10_boss_walk_anim',
      slam: 'm10_boss_slam_anim',
      charge: 'm10_boss_charge_anim',
      fire: 'm10_boss_fire_anim',
      stunned: 'm10_boss_stunned_anim',
      damage: 'm10_boss_damage_anim',
      phase_two: 'm10_boss_p2_anim',
      defeat: 'm10_boss_defeat_anim',
    };
    this.bossSprite.play(animMap[state], true);
  }

  private fireBossProjectile(tx: number, ty: number): void {
    const p = this.projectiles.find((pr) => !pr.active);
    if (!p) return;
    const ang = Math.atan2(ty - this.bossY, tx - this.bossX);
    const spd = this.bossPhase === 3 ? 270 : 215;
    p.active = true;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd;
    p.sprite.setPosition(this.bossX - 24, this.bossY - 8).setVisible(true);
  }

  private spawnBossHelperDrone(): void {
    this.addEliteDrone(ARENA_START_X + 320, 210, 180, 95);
  }

  checkCollectiblesAndProgress(
    heroX: number,
    heroY: number,
    onCollect: (kind: CollectibleItem['kind'], x: number, y: number) => void,
    onCheckpoint: (x: number, y: number) => void,
    _onGoal: () => void,
  ): void {
    for (const c of this.collectibles) {
      if (c.collected) continue;
      if (Phaser.Math.Distance.Between(heroX, heroY, c.sprite.x, c.sprite.y) <= 28) {
        c.collected = true;
        c.sprite.setVisible(false);
        onCollect(c.kind, c.sprite.x, c.sprite.y);
      }
    }
    for (const cp of this.checkpoints) {
      if (!cp.activated && heroX >= cp.x - 16) {
        cp.activated = true;
        cp.sprite.setTint(0x4af4ff);
        onCheckpoint(cp.x, cp.y);
      }
    }
  }

  destroy(): void {
    const world = this.scene.matter?.world as (Phaser.Physics.Matter.World & { localWorld?: unknown }) | undefined;
    if (world && world.localWorld) {
      for (const b of this.bodies) world.remove(b);
    }
    this.bodies.length = 0;
    for (const v of this.visuals) v.destroy();
    this.visuals.length = 0;
    for (const c of this.collectibles) c.sprite.destroy();
    this.collectibles.length = 0;
    for (const cp of this.checkpoints) cp.sprite.destroy();
    this.checkpoints.length = 0;
    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles.length = 0;
    this.bossSprite?.destroy();
    this.bossShield?.destroy();
    this.sky.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.bgNear.destroy();
    this.labBg.destroy();
    this.arenaBg.destroy();
    this.victoryBg.destroy();
    this.bossBarBg.destroy();
    this.bossBarFill.destroy();
    this.bossLabel.destroy();
  }

  private buildCourse(): void {
    this.addFortressBlock(40, 440, 440, 260, 'fortress');
    this.addCoinArc(280, 365, 4, 48);

    let curX = 620;
    let idx = 0;
    while (curX < ARENA_START_X - 420) {
      const inLab = curX >= LAB_START_X;
      const w = inLab ? 320 + (idx % 2) * 64 : 280 + (idx % 3) * 48;
      const topY = 415 + ((idx % 4) - 1) * 24;

      if (idx % 4 === 1) {
        this.addMovingPlatform(curX + w * 0.5, topY, 128, 32, 48, 14, 1.5, idx * 0.6);
      } else {
        this.addFortressBlock(curX, topY, w, 280, inLab ? 'lab' : 'fortress');
        if (!inLab && idx % 3 === 0) {
          this.addLaserBarrier(curX + w * 0.55, topY - 130, topY, 2.8, idx * 0.4);
        }
        if (inLab && idx % 3 === 2) {
          this.addMechArm(curX + w * 0.5, 130, 130, 1.8, idx * 0.5);
        }
        if (idx % 2 === 0) {
          this.addEliteDrone(curX + w * 0.5, topY - 68, 78, 80);
        }
      }

      if (inLab) {
        this.addLabCeiling(curX - 30, w + 180);
      }

      const gap = 155 + (idx % 3) * 28;
      this.addAnchor(curX + w + gap * 0.5, inLab ? 148 : topY - 195);
      this.addCoinArc(curX + 60, topY - 75, 4, 48);

      if (idx === 8 || idx === 16 || idx === 24 || idx === 32 || idx === 40 || idx === 48) {
        this.addCheckpoint(curX + 70, topY);
      }

      curX += w + gap;
      idx += 1;
    }

    // Lab entrance & exit security doors
    const labDoor = this.scene.add.image(LAB_START_X - 20, 382, 'm10_security_door', 3).setDepth(-1);
    this.visuals.push(labDoor);
  }

  private buildBossArena(): void {
    // Reinforced rooftop boss arena floor (640px wide)
    const floorBody = this.scene.matter.add.rectangle(ARENA_START_X + ARENA_WIDTH * 0.5, 440 + 120, ARENA_WIDTH, 240, {
      isStatic: true,
      friction: 0.9,
      label: 'building',
    });
    this.bodies.push(floorBody);

    const cols = Math.ceil(ARENA_WIDTH / 64);
    for (let c = 0; c < cols; c++) {
      const tile = this.scene.add
        .image(ARENA_START_X + c * 64 + 32, 440 + 24, 'm10_boss_arena_floor', c % 4)
        .setDepth(0);
      this.visuals.push(tile);
    }

    // Arena checkpoint so losing in boss fight respawns right here
    this.addCheckpoint(ARENA_START_X + 52, 440);

    // 3 elevated arena platforms for aerial combat
    const platCoords: Array<[number, number]> = [
      [ARENA_START_X + 130, 320],
      [ARENA_START_X + 320, 250],
      [ARENA_START_X + 510, 320],
    ];
    for (let i = 0; i < platCoords.length; i++) {
      const [px, py] = platCoords[i];
      const sprite = this.scene.add.image(px, py, 'm10_boss_arena_platforms', i % 4).setDisplaySize(128, 28).setDepth(2);
      const body = this.scene.matter.add.rectangle(px, py, 128, 24, {
        isStatic: true,
        friction: 0.9,
        label: 'building',
      });
      this.visuals.push(sprite);
      this.bodies.push(body);
      this.arenaPlatforms.push({ sprite, body, x: px, y: py, w: 128, collapsed: false, timer: 0 });
    }

    // 3 overhead arena web anchors
    this.addAnchor(ARENA_START_X + 140, 140);
    this.addAnchor(ARENA_START_X + 320, 120);
    this.addAnchor(ARENA_START_X + 500, 140);

    // Giant Mechanical Guardian Boss (128x128)
    this.bossSprite = this.scene.add.sprite(this.bossX, this.bossY, 'm10_boss_idle', 0).setScale(1.25).setDepth(10);
    this.bossSprite.play('m10_boss_idle_anim');
    this.bossShield = this.scene.add.sprite(this.bossX, this.bossY, 'm10_shield_effect', 0).setScale(2.2).setDepth(11).setVisible(false);
    this.bossShield.play('m10_shield_anim');
  }

  private addFortressBlock(x: number, topY: number, w: number, h: number, style: 'fortress' | 'lab'): void {
    const cx = x + w * 0.5;
    const cy = topY + h * 0.5;
    const body = this.scene.matter.add.rectangle(cx, cy, w, h, {
      isStatic: true,
      friction: 0.9,
      label: 'building',
    });
    this.bodies.push(body);

    const key = style === 'fortress' ? 'm10_fortress_tiles' : 'm10_laboratory_tiles';
    const cols = Math.ceil(w / 64);
    const rows = Math.ceil(h / 64);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const frame = r === 0 ? c % 4 : 4 + ((c + r) % 4);
        const tile = this.scene.add.image(x + c * 64 + 32, topY + r * 64 + 32, key, frame).setDepth(-2);
        this.visuals.push(tile);
      }
    }
  }

  private addLabCeiling(x: number, w: number): void {
    const cols = Math.ceil(w / 64);
    for (let c = 0; c < cols; c++) {
      const tile = this.scene.add.image(x + c * 64 + 32, 118, 'm10_laboratory_tiles', c % 4).setDepth(-1);
      this.visuals.push(tile);
    }
  }

  private addMovingPlatform(
    cx: number,
    cy: number,
    w: number,
    h: number,
    ampX: number,
    ampY: number,
    speed: number,
    phase: number,
  ): void {
    const sprite = this.scene.add.image(cx, cy, 'm10_energy_platform').setDisplaySize(w, h).setDepth(2);
    const body = this.scene.matter.add.rectangle(cx, cy, w, h, {
      isStatic: true,
      friction: 0.95,
      label: 'building',
    });
    this.visuals.push(sprite);
    this.bodies.push(body);
    this.movingPlatforms.push({ sprite, body, originX: cx, originY: cy, ampX, ampY, speed, phase, w, h, vx: 0, vy: 0 });
  }

  private addLaserBarrier(x: number, topY: number, bottomY: number, cycleSec: number, phase: number): void {
    const emitter = this.scene.add.image(x, topY, 'm10_laser_emitter', 1).setDepth(3);
    const h = bottomY - topY;
    const beam = this.scene.add.rectangle(x, topY + h * 0.5, 5, h, 0xe6243c, 0.85).setDepth(5);
    this.visuals.push(emitter, beam);
    this.lasers.push({ emitter, beam, x, topY, bottomY, cycleSec, phase, active: true });
  }

  private addMechArm(pivotX: number, pivotY: number, length: number, speed: number, phase: number): void {
    const arm = this.scene.add.image(pivotX, pivotY + 32, 'm10_mechanical_arm', 0).setDepth(3);
    const claw = this.scene.add.image(pivotX, pivotY + length, 'm10_mechanical_arm', 1).setDepth(4);
    this.visuals.push(arm, claw);
    this.mechArms.push({ arm, claw, pivotX, pivotY, length, speed, phase, clawX: pivotX, clawY: pivotY + length });
  }

  private addEliteDrone(x: number, y: number, spanX: number, speed: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm10_elite_drone').setDepth(5);
    sprite.play('m10_drone_fly');
    this.visuals.push(sprite);
    this.drones.push({ sprite, originX: x, originY: y, spanX, speed, dir: 1, destroyed: false });
  }

  private addAnchor(x: number, y: number): void {
    const dot = this.scene.add.circle(x, y, 5, 0x4af4ff).setDepth(4);
    this.visuals.push(dot);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addCoinArc(startX: number, y: number, count: number, stepX: number): void {
    for (let i = 0; i < count; i++) {
      const cx = startX + i * stepX;
      const arcY = y - Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 34;
      const sprite = this.scene.add.sprite(cx, arcY, 'collectibles', 0).setScale(0.7).setDepth(12);
      sprite.play('coin_spin');
      this.collectibles.push({
        id: this.nextCollectId++,
        kind: 'coin',
        sprite,
        collected: false,
      });
    }
  }

  private addCheckpoint(x: number, roofY: number): void {
    const sprite = this.scene.add.image(x, roofY, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0x4af4ff);
    this.checkpoints.push({ x, y: roofY, sprite, activated: false });
  }
}
