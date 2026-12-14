import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface CollapsingPlatform {
  sprite: Phaser.GameObjects.Sprite;
  body: MatterJS.BodyType;
  x: number;
  y: number;
  w: number;
  state: 'idle' | 'warning' | 'collapsed';
  timer: number;
}

interface HangingBeam {
  pivotX: number;
  pivotY: number;
  length: number;
  maxAngle: number;
  speed: number;
  phase: number;
  beam: Phaser.GameObjects.Image;
  ropeGfx: Phaser.GameObjects.Graphics;
  anchor: WebAnchor;
}

interface FallingDebris {
  sprite: Phaser.GameObjects.Sprite;
  warnLight: Phaser.GameObjects.Sprite;
  x: number;
  spawnY: number;
  resetY: number;
  cycleSec: number;
  phase: number;
  fallSpeed: number;
  active: boolean;
}

interface DamagedDrone {
  sprite: Phaser.GameObjects.Sprite;
  originX: number;
  originY: number;
  spanX: number;
  speed: number;
  dir: 1 | -1;
  destroyed: boolean;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 2000;

/**
 * Mission 09: THE FINAL SWING (2000m)
 * - High-speed escape with approaching collapse danger zone behind player
 * - 3 sections: Initial city collapse (0–650m), Continuous aerial escape (650–1350m),
 *   Final high-speed swing sequence (1350–2000m)
 * - Collapsing rooftop sections with clear warnings, falling rotating debris,
 *   loose hanging steel beams as dynamic anchors, damaged drones, and dynamic camera zoom-out
 * - Stable escape checkpoints reset danger zone on respawn
 */
export class Mission09FinalSwing {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly bgNear: Phaser.GameObjects.TileSprite;
  private readonly fgDust: Phaser.GameObjects.TileSprite;
  private readonly dangerWall: Phaser.GameObjects.Rectangle;
  private readonly dangerEdge: Phaser.GameObjects.Rectangle;

  private readonly anchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];

  private readonly collapsingPlatforms: CollapsingPlatform[] = [];
  private readonly hangingBeams: HangingBeam[] = [];
  private readonly debrisList: FallingDebris[] = [];
  private readonly drones: DamagedDrone[] = [];
  private readonly dustPool: Phaser.GameObjects.Sprite[] = [];

  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;
  private dangerX = -260;
  private lastCheckpointX = 120;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm09_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-42);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm09_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm09_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm09_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

    this.fgDust = scene.add
      .tileSprite(0, 0, w, h, 'm09_foreground_dust')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(44)
      .setAlpha(0.42);

    this.dangerWall = scene.add.rectangle(this.dangerX - 240, 340, 480, 1400, 0x991b1b, 0.48).setDepth(38);
    this.dangerEdge = scene.add.rectangle(this.dangerX, 340, 14, 1400, 0xff4500, 0.85).setDepth(39);

    for (let i = 0; i < 6; i++) {
      const sp = scene.add.sprite(-200, -200, 'm09_dust_burst').setDepth(9).setVisible(false);
      this.dustPool.push(sp);
    }

    this.buildCourse();
  }

  getStartingHeroPos(): { x: number; y: number } {
    return { x: this.startX, y: 390 };
  }

  getAnchors(): readonly WebAnchor[] {
    return this.anchors;
  }

  ensureGeneratedUntil(_targetX: number): void {}
  pruneBehind(_minX: number): void {}

  onRespawnResetDanger(): void {
    this.dangerX = this.lastCheckpointX - 360;
  }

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
    this.fgDust.setSize(w, h);
  }

  update(
    dtMs: number,
    timeSec: number,
    camScrollX: number,
    hero: {
      sprite: Phaser.Physics.Matter.Sprite;
      body: MatterJS.BodyType;
      isDead: () => boolean;
      takeDamage: (amt: number, knockX: number) => boolean;
    },
    onDroneStomp: (x: number, y: number) => void,
    onHeroHit: (died: boolean) => void,
  ): void {
    const dt = dtMs / 1000;
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;
    const distMeters = Math.max(0, (hx - this.startX) / PIXELS_PER_METER);

    this.bgFar.tilePositionX = camScrollX * 0.14;
    this.bgMid.tilePositionX = camScrollX * 0.34;
    this.bgNear.tilePositionX = camScrollX * 0.56;
    this.fgDust.tilePositionX += dt * 75;
    this.fgDust.tilePositionY -= dt * 18;

    // Dynamic camera zoom-out at higher swing speeds so upcoming anchors & platforms stay visible
    const speedMag = Math.hypot(hero.body.velocity.x, hero.body.velocity.y);
    const targetZoom = speedMag > 6.5 ? Phaser.Math.Clamp(1 - (speedMag - 6.5) * 0.035, 0.78, 1) : 1;
    const cam = this.scene.cameras.main;
    cam.setZoom(Phaser.Math.Linear(cam.zoom, targetZoom, Math.min(1, dt * 3.2)));

    // Approaching danger zone behind the player
    const dangerSpeed = distMeters < 650 ? 92 : distMeters < 1350 ? 110 : 125;
    this.dangerX += dangerSpeed * dt;
    if (this.dangerX < hx - 640) {
      this.dangerX = hx - 640;
    }
    this.dangerWall.setPosition(this.dangerX - 240, hy);
    this.dangerEdge.setPosition(this.dangerX, hy);

    if (!hero.isDead() && hx <= this.dangerX + 12) {
      const died = hero.takeDamage(35, 7);
      this.dangerX = hx - 320;
      onHeroHit(died);
    }

    const MatterBody = (Phaser.Physics.Matter as unknown as {
      Matter: {
        Body: {
          setVelocity: (b: MatterJS.BodyType, vel: { x: number; y: number }) => void;
        };
      };
    }).Matter.Body;

    // 1. Hanging loose steel beams (dynamic swinging anchors)
    for (const hb of this.hangingBeams) {
      const ang = Math.sin(timeSec * hb.speed + hb.phase) * hb.maxAngle;
      const ex = hb.pivotX + Math.sin(ang) * hb.length;
      const ey = hb.pivotY + Math.cos(ang) * hb.length;
      hb.anchor.x = ex;
      hb.anchor.y = ey;
      hb.beam.setPosition(ex, ey).setRotation(ang * 0.6);
      hb.ropeGfx.clear();
      hb.ropeGfx.lineStyle(3, 0x64748b, 1);
      hb.ropeGfx.lineBetween(hb.pivotX, hb.pivotY, ex, ey);
    }

    // 2. Collapsing rooftop platforms with visible warning before destruction
    for (const cp of this.collapsingPlatforms) {
      if (cp.state === 'idle') {
        const standing =
          !hero.isDead() &&
          Math.abs(hx - cp.x) <= cp.w * 0.5 + 8 &&
          hy >= cp.y - 38 &&
          hy <= cp.y + 8 &&
          hero.body.velocity.y >= -0.5;
        if (standing) {
          cp.state = 'warning';
          cp.timer = 0.65;
          cp.sprite.setTint(0xffbe2e);
        }
      } else if (cp.state === 'warning') {
        cp.timer -= dt;
        cp.sprite.setX(cp.x + Math.sin(timeSec * 55) * 3);
        if (cp.timer <= 0) {
          cp.state = 'collapsed';
          cp.timer = 2.6;
          cp.sprite.setX(cp.x).clearTint();
          cp.sprite.play('m09_collapse_anim', true);
          cp.body.collisionFilter.mask = 0;
          this.spawnDust(cp.x, cp.y);
        }
      } else {
        cp.timer -= dt;
        if (cp.timer <= 0) {
          cp.state = 'idle';
          cp.sprite.setFrame(0);
          cp.body.collisionFilter.mask = 0xffffffff;
        }
      }
    }

    // 3. Falling rotating debris with warning lights
    for (const db of this.debrisList) {
      const t = ((timeSec + db.phase) % db.cycleSec) / db.cycleSec;
      const warning = t >= 0.35 && t < 0.55;
      const falling = t >= 0.55;
      db.warnLight.setVisible(warning);
      if (falling && !db.active) {
        db.active = true;
        db.sprite.setPosition(db.x, db.spawnY).setVisible(true);
      } else if (!falling && db.active) {
        db.active = false;
        db.sprite.setVisible(false);
      }
      if (db.active) {
        db.sprite.y += db.fallSpeed * dt;
        if (db.sprite.y > db.resetY) {
          db.sprite.setVisible(false);
        } else if (!hero.isDead()) {
          if (Math.abs(hx - db.sprite.x) < 22 && Math.abs(hy - db.sprite.y) < 22) {
            const knock = hx < db.sprite.x ? -5 : 5;
            const died = hero.takeDamage(22, knock);
            db.sprite.setVisible(false);
            onHeroHit(died);
          }
        }
      }
    }

    // 4. Damaged patrolling drones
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
          if (dy < -10 && hero.body.velocity.y > 0) {
            d.destroyed = true;
            d.sprite.setVisible(false);
            MatterBody.setVelocity(hero.body, { x: hero.body.velocity.x, y: -8 });
            onDroneStomp(nx, d.sprite.y);
          } else {
            const knock = hx < nx ? -5 : 5;
            const died = hero.takeDamage(25, knock);
            onHeroHit(died);
          }
        }
      }
    }
  }

  checkCollectiblesAndProgress(
    heroX: number,
    heroY: number,
    onCollect: (kind: CollectibleItem['kind'], x: number, y: number) => void,
    onCheckpoint: (x: number, y: number) => void,
    onGoal: () => void,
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
        cp.sprite.setTint(0x4af0ff);
        this.lastCheckpointX = cp.x;
        onCheckpoint(cp.x, cp.y);
      }
    }
    if (this.goalMarker && heroX >= this.goalMarker.x - 24 && Math.abs(heroY - this.goalMarker.y) < 170) {
      onGoal();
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
    for (const d of this.dustPool) d.destroy();
    this.dustPool.length = 0;
    this.sky.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.bgNear.destroy();
    this.fgDust.destroy();
    this.dangerWall.destroy();
    this.dangerEdge.destroy();
    this.goalMarker?.visual.destroy();
    this.goalMarker = null;
  }

  private spawnDust(x: number, y: number): void {
    const sp = this.dustPool.find((d) => !d.visible) ?? this.dustPool[0];
    if (!sp) return;
    sp.setPosition(x, y).setVisible(true);
    sp.play('m09_dust_anim', true);
    sp.once('animationcomplete', () => sp.setVisible(false));
  }

  private buildCourse(): void {
    // Starting stable rooftop
    this.addRuinedBuilding(40, 440, 460, 260, 'brick');
    this.addSmoke(200, 420);
    this.addEmergencyLight(360, 424);
    this.addCoinArc(280, 365, 4, 48);

    const goalX = this.startX + TARGET_METERS * PIXELS_PER_METER;
    let curX = 630;
    let idx = 0;
    while (curX < goalX - 540) {
      const distM = (curX - this.startX) / PIXELS_PER_METER;
      const inSec1 = distM < 650;
      const inSec2 = distM >= 650 && distM < 1350;

      const style: 'brick' | 'concrete' = idx % 2 === 0 ? 'brick' : 'concrete';
      const w = inSec1 ? 320 + (idx % 3) * 48 : inSec2 ? 256 + (idx % 2) * 48 : 224 + (idx % 2) * 32;
      const topY = 410 + ((idx % 4) - 1) * 26;

      if (idx % 4 === 2) {
        // Collapsing rooftop section
        this.addCollapsingPlatform(curX, topY, 192);
        this.addStaticAnchor(curX + 96, topY - 195);
      } else {
        this.addRuinedBuilding(curX, topY, w, 280, style);
        if (idx % 3 === 0) this.addEmergencyLight(curX + 44, topY - 14);
        if (idx % 5 === 1) this.addSmoke(curX + w - 50, topY - 16);
      }

      // Gap anchors: hanging steel beams in Sec 2 & Sec 3, steel frames in Sec 1
      const gap = inSec1 ? 145 + (idx % 3) * 28 : inSec2 ? 190 + (idx % 3) * 30 : 215 + (idx % 3) * 32;
      const anchorX = curX + w + gap * 0.5;
      if (!inSec1 && idx % 2 === 1) {
        this.addHangingBeam(anchorX, 125, 125, 0.5, 2.0, idx * 0.6);
      } else {
        this.addSteelAnchor(anchorX, topY - 195);
      }

      // Falling debris & damaged drones
      if (idx % 3 === 1) {
        this.addFallingDebris(curX + w * 0.5, topY - 290, topY + 60, inSec1 ? 3.2 : 2.5, idx * 0.45);
      }
      if (!inSec1 && idx % 4 === 0) {
        this.addDrone(curX + w * 0.5, topY - 70, 85, 76);
      }

      this.addCoinArc(curX + 60, topY - 75, 4, 48);

      // Stable reinforced checkpoints
      if (idx === 6 || idx === 13 || idx === 20 || idx === 27 || idx === 34 || idx === 41) {
        this.addCheckpoint(curX + 80, topY);
      }

      curX += (idx % 4 === 2 ? 192 : w) + gap;
      idx += 1;
    }

    // Final Goal Platform at 2000m
    this.addRuinedBuilding(goalX - 180, 420, 420, 280, 'concrete');
    this.addSteelAnchor(goalX - 60, 220);
    this.addGoalBeacon(goalX, 420);
  }

  private addRuinedBuilding(x: number, topY: number, w: number, h: number, style: 'brick' | 'concrete'): void {
    const cx = x + w * 0.5;
    const cy = topY + h * 0.5;
    const body = this.scene.matter.add.rectangle(cx, cy, w, h, {
      isStatic: true,
      friction: 0.9,
      label: 'building',
    });
    this.bodies.push(body);

    const key = style === 'brick' ? 'm09_damaged_brick_tiles' : 'm09_damaged_concrete_tiles';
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

  private addCollapsingPlatform(x: number, topY: number, w: number): void {
    const cx = x + w * 0.5;
    const sprite = this.scene.add
      .sprite(cx, topY + 12, 'm09_collapse_platform', 0)
      .setDisplaySize(w, 48)
      .setDepth(2);
    const body = this.scene.matter.add.rectangle(cx, topY + 12, w, 24, {
      isStatic: true,
      friction: 0.9,
      label: 'building',
    });
    this.visuals.push(sprite);
    this.bodies.push(body);
    this.collapsingPlatforms.push({ sprite, body, x: cx, y: topY, w, state: 'idle', timer: 0 });
  }

  private addSteelAnchor(x: number, y: number): void {
    const steel = this.scene.add.image(x, y - 16, 'm09_exposed_steel_tiles', 0).setDepth(1);
    const dot = this.scene.add.circle(x, y, 5, 0xffbe2e).setDepth(4);
    this.visuals.push(steel, dot);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addStaticAnchor(x: number, y: number): void {
    const dot = this.scene.add.circle(x, y, 5, 0xffbe2e).setDepth(4);
    this.visuals.push(dot);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addHangingBeam(
    pivotX: number,
    pivotY: number,
    length: number,
    maxAngle: number,
    speed: number,
    phase: number,
  ): void {
    const ropeGfx = this.scene.add.graphics().setDepth(3);
    const beam = this.scene.add.image(pivotX, pivotY + length, 'm09_hanging_beam').setDepth(4);
    this.visuals.push(ropeGfx, beam);
    const anchor: WebAnchor = { buildingId: this.nextAnchorGroupId++, x: pivotX, y: pivotY + length };
    this.hangingBeams.push({ pivotX, pivotY, length, maxAngle, speed, phase, beam, ropeGfx, anchor });
  }

  private addFallingDebris(x: number, spawnY: number, resetY: number, cycleSec: number, phase: number): void {
    const warnLight = this.scene.add.sprite(x, spawnY + 40, 'm09_emergency_light').setDepth(6).setVisible(false);
    warnLight.play('m09_emg_light');
    const sprite = this.scene.add.sprite(x, spawnY, 'm09_debris_rotation').setDepth(6).setVisible(false);
    sprite.play('m09_debris_spin');
    this.visuals.push(warnLight, sprite);
    this.debrisList.push({ sprite, warnLight, x, spawnY, resetY, cycleSec, phase, fallSpeed: 280, active: false });
  }

  private addDrone(x: number, y: number, spanX: number, speed: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm09_damaged_drone').setDepth(5);
    sprite.play('m09_drone_anim');
    this.visuals.push(sprite);
    this.drones.push({ sprite, originX: x, originY: y, spanX, speed, dir: 1, destroyed: false });
  }

  private addSmoke(x: number, y: number): void {
    const sp = this.scene.add.sprite(x, y, 'm09_smoke_loop').setScale(1.4).setDepth(1);
    sp.play('m09_smoke_anim');
    this.visuals.push(sp);
  }

  private addEmergencyLight(x: number, y: number): void {
    const sp = this.scene.add.sprite(x, y, 'm09_emergency_light').setDepth(2);
    sp.play('m09_emg_light');
    this.visuals.push(sp);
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
    const sprite = this.scene.add.image(x, roofY - 16, 'm09_escape_checkpoint').setDepth(4);
    this.checkpoints.push({ x, y: roofY, sprite, activated: false });
  }

  private addGoalBeacon(x: number, roofY: number): void {
    const c = this.scene.add.container(x, roofY - 48).setDepth(6);
    const pillar = this.scene.add.rectangle(0, 12, 22, 64, 0x4af0ff).setStrokeStyle(2, 0x141012);
    const label = this.scene.add.bitmapText(0, -34, 'font', 'EXIT 2000M').setOrigin(0.5).setScale(0.75).setTint(0x4af0ff);
    c.add([pillar, label]);
    this.goalMarker = { x, y: roofY - 48, visual: c };
  }
}
