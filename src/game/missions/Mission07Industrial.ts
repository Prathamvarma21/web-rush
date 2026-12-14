import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface ConveyorBelt {
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: 1 | -1;
  pushSpeed: number;
}

interface MechanicalPress {
  base: Phaser.GameObjects.Image;
  piston: Phaser.GameObjects.Image;
  warnLight: Phaser.GameObjects.Rectangle;
  x: number;
  topY: number;
  travel: number;
  cycleSec: number;
  phase: number;
  pistonY: number;
}

interface SteamHazard {
  vent: Phaser.GameObjects.Image;
  burst: Phaser.GameObjects.Sprite;
  warnGlow: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  cycleSec: number;
  phase: number;
  active: boolean;
}

interface ElectricHazard {
  spark: Phaser.GameObjects.Sprite;
  warnRect: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  cycleSec: number;
  phase: number;
  active: boolean;
}

interface FactoryRobot {
  sprite: Phaser.GameObjects.Sprite;
  originX: number;
  originY: number;
  spanX: number;
  speed: number;
  dir: 1 | -1;
  destroyed: boolean;
}

interface MovingPlatform {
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

interface LiquidPool {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 1400;
const INTERIOR_START_X = 120 + 450 * PIXELS_PER_METER; // 450m
const INTERIOR_END_X = 120 + 950 * PIXELS_PER_METER;   // 950m

/**
 * Mission 07: INDUSTRIAL DISTRICT (1400m)
 * - Section A (0–450m): Exterior factory rooftops, pipes, smokestacks, factory entrance door
 * - Section B (450–950m): Enclosed interior mechanical facility (interior_bg, ceiling web anchors,
 *   velocity-affecting conveyor belts, rotating fans, timed steam vents, mechanical presses, hazard liquid)
 * - Section C (950–1400m): Industrial escape (faster machinery, walking factory robots, electric sparks,
 *   moving platforms, goal at 1400m)
 */
export class Mission07Industrial {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly bgNear: Phaser.GameObjects.TileSprite;
  private readonly interiorBg: Phaser.GameObjects.TileSprite;

  private readonly anchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];

  private readonly conveyors: ConveyorBelt[] = [];
  private readonly presses: MechanicalPress[] = [];
  private readonly steamHazards: SteamHazard[] = [];
  private readonly electricHazards: ElectricHazard[] = [];
  private readonly robots: FactoryRobot[] = [];
  private readonly movingPlatforms: MovingPlatform[] = [];
  private readonly liquidPools: LiquidPool[] = [];

  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;
  private interiorAlpha = 0;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm07_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-42);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm07_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm07_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm07_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

    this.interiorBg = scene.add
      .tileSprite(0, 0, w, h, 'm07_interior_bg')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-8)
      .setAlpha(0)
      .setVisible(false);
    this.interiorBg.tileScaleX = 0.85;
    this.interiorBg.tileScaleY = h / 512;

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
    this.interiorBg.setSize(w, h);
    this.interiorBg.tileScaleY = h / 512;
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
    onRobotStomp: (x: number, y: number) => void,
    onHeroHit: (died: boolean) => void,
  ): void {
    const dt = dtMs / 1000;
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;

    // Smooth exterior <-> interior backdrop transition
    const inInterior = hx >= INTERIOR_START_X - 90 && hx <= INTERIOR_END_X + 90;
    const targetAlpha = inInterior ? 1 : 0;
    this.interiorAlpha = Phaser.Math.Linear(this.interiorAlpha, targetAlpha, Math.min(1, dt * 4.5));

    if (this.interiorAlpha > 0.01) {
      this.interiorBg.setVisible(true).setAlpha(this.interiorAlpha);
      this.interiorBg.tilePositionX = camScrollX * 0.35;
    } else {
      this.interiorBg.setVisible(false);
    }

    const showOutdoor = this.interiorAlpha < 0.98;
    const outAlpha = 1 - this.interiorAlpha;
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

    // 1. Conveyor belts physically push player when standing on top
    if (!hero.isDead()) {
      for (const belt of this.conveyors) {
        const onTop =
          Math.abs(hx - belt.x) <= belt.w * 0.5 + 10 &&
          hy >= belt.y - belt.h * 0.5 - 26 &&
          hy <= belt.y - belt.h * 0.5 + 8 &&
          hero.body.velocity.y >= -0.5;
        if (onTop) {
          MatterBody.setVelocity(hero.body, {
            x: Phaser.Math.Clamp(hero.body.velocity.x + belt.dir * belt.pushSpeed * dt * 8, -9, 9),
            y: hero.body.velocity.y,
          });
        }
      }
    }

    // 2. Moving platforms (Section C)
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

    // 3. Mechanical presses with deterministic warning -> slam -> retract cycle
    for (const press of this.presses) {
      const t = ((timeSec + press.phase) % press.cycleSec) / press.cycleSec;
      let offset = 0;
      let warn = false;
      if (t < 0.4) {
        offset = 0;
      } else if (t < 0.58) {
        warn = true;
        offset = 6;
      } else if (t < 0.72) {
        const k = (t - 0.58) / 0.14;
        offset = 6 + k * (press.travel - 6);
      } else if (t < 0.84) {
        offset = press.travel;
      } else {
        const k = (t - 0.84) / 0.16;
        offset = press.travel * (1 - k);
      }
      press.pistonY = press.topY + 46 + offset;
      press.piston.setY(press.pistonY);
      press.warnLight.setVisible(warn || (t >= 0.58 && t < 0.84));
      press.warnLight.setFillStyle(warn ? 0xf59e0b : 0xef4444, warn ? 0.9 : 0.95);

      if (!hero.isDead() && t >= 0.58 && t < 0.84) {
        if (Math.abs(hx - press.x) < 26 && Math.abs(hy - press.pistonY) < 34) {
          const knock = hx < press.x ? -5 : 5;
          const died = hero.takeDamage(25, knock);
          onHeroHit(died);
        }
      }
    }

    // 4. Timed steam vents with warning glow
    for (const st of this.steamHazards) {
      const t = ((timeSec + st.phase) % st.cycleSec) / st.cycleSec;
      const warning = t >= 0.45 && t < 0.62;
      const active = t >= 0.62 && t < 0.88;
      st.warnGlow.setVisible(warning);
      if (active && !st.active) {
        st.active = true;
        st.burst.setVisible(true);
        st.burst.play('m07_steam_anim', true);
      } else if (!active && st.active) {
        st.active = false;
        st.burst.setVisible(false);
      }
      if (active && !hero.isDead()) {
        if (Math.abs(hx - st.x) < 24 && hy >= st.y - 68 && hy <= st.y + 8) {
          const knock = hx < st.x ? -4.5 : 4.5;
          const died = hero.takeDamage(20, knock);
          onHeroHit(died);
        }
      }
    }

    // 5. Electric spark hazards (Section C)
    for (const el of this.electricHazards) {
      const t = ((timeSec + el.phase) % el.cycleSec) / el.cycleSec;
      const warning = t >= 0.42 && t < 0.58;
      const active = t >= 0.58 && t < 0.9;
      el.warnRect.setVisible(warning);
      el.active = active;
      el.spark.setVisible(active);
      if (active && !hero.isDead()) {
        if (Math.abs(hx - el.x) < 22 && Math.abs(hy - el.y) < 22) {
          const knock = hx < el.x ? -5 : 5;
          const died = hero.takeDamage(22, knock);
          onHeroHit(died);
        }
      }
    }

    // 6. Walking factory robots (Section C)
    for (const r of this.robots) {
      if (r.destroyed) continue;
      let nx = r.sprite.x + r.dir * r.speed * dt;
      if (nx > r.originX + r.spanX) {
        nx = r.originX + r.spanX;
        r.dir = -1;
        r.sprite.setFlipX(true);
      } else if (nx < r.originX - r.spanX) {
        nx = r.originX - r.spanX;
        r.dir = 1;
        r.sprite.setFlipX(false);
      }
      r.sprite.setX(nx);

      if (!hero.isDead()) {
        const dx = Math.abs(hx - nx);
        const dy = hy - r.sprite.y;
        if (dx < 26 && Math.abs(dy) < 28) {
          if (dy < -10 && hero.body.velocity.y > 0) {
            r.destroyed = true;
            r.sprite.setVisible(false);
            MatterBody.setVelocity(hero.body, { x: hero.body.velocity.x, y: -7.5 });
            onRobotStomp(nx, r.sprite.y);
          } else {
            const knock = hx < nx ? -5 : 5;
            const died = hero.takeDamage(25, knock);
            onHeroHit(died);
          }
        }
      }
    }

    // 7. Hazardous liquid pools
    if (!hero.isDead()) {
      for (const pool of this.liquidPools) {
        if (Math.abs(hx - pool.x) <= pool.w * 0.5 - 6 && hy >= pool.y - pool.h * 0.5 - 12) {
          const died = hero.takeDamage(35, 0);
          onHeroHit(died);
          break;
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
        cp.sprite.setTint(0x4ade80);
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
      for (const b of this.bodies) {
        world.remove(b);
      }
    }
    this.bodies.length = 0;
    for (const v of this.visuals) v.destroy();
    this.visuals.length = 0;
    for (const c of this.collectibles) c.sprite.destroy();
    this.collectibles.length = 0;
    for (const cp of this.checkpoints) cp.sprite.destroy();
    this.checkpoints.length = 0;
    this.sky.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.bgNear.destroy();
    this.interiorBg.destroy();
    this.goalMarker?.visual.destroy();
    this.goalMarker = null;
  }

  private buildCourse(): void {
    // ── SECTION A: Exterior Factory Rooftops (0–450m) ────────────────────────
    this.addFactoryBlock(40, 440, 460, 260, 0);
    this.addSmokestack(180, 440, 110);
    this.addCoinArc(320, 360, 4, 48);

    // Pipe bridge + anchor
    this.addPipeAnchor(620, 260);
    this.addFactoryBlock(560, 460, 360, 240, 2);
    this.addSteamHazard(740, 460, 3.2, 0.2);
    this.addCoinArc(660, 360, 4, 45);

    this.addPipeAnchor(1080, 240);
    this.addFactoryBlock(990, 430, 380, 270, 1);
    this.addProp(1120, 430, 2);
    this.addSmokestack(1280, 430, 120);

    // Exterior gaps with overhead pipe anchors
    let curX = 1480;
    for (let i = 0; i < 14; i++) {
      const w = 320 + (i % 3) * 60;
      const topY = 415 + ((i % 4) - 1) * 28;
      this.addFactoryBlock(curX, topY, w, 280, i % 4);
      this.addPipeAnchor(curX + w * 0.5, topY - 190);
      this.addCoinArc(curX + 60, topY - 65, 3, 52);

      if (i % 3 === 1) {
        this.addSmokestack(curX + w - 70, topY, 95);
      }
      if (i % 2 === 0 && i > 0) {
        this.addSteamHazard(curX + w * 0.55, topY, 3.0, i * 0.45);
      }
      if (i === 5) {
        this.addCheckpoint(curX + 90, topY - 22);
      }
      if (i === 11) {
        this.addCheckpoint(curX + 90, topY - 22);
      }
      curX += w + 145 + (i % 3) * 35;
    }

    // Section A -> B: Factory Entrance Gate at ~450m
    this.addFactoryBlock(INTERIOR_START_X - 240, 430, 440, 270, 0);
    this.addFactoryDoor(INTERIOR_START_X - 30, 430, 1);
    this.addCheckpoint(INTERIOR_START_X + 60, 408);

    // ── SECTION B: Interior Mechanical Facility (450–950m) ───────────────────
    let bx = INTERIOR_START_X + 200;
    for (let i = 0; i < 17; i++) {
      const topY = 440 + ((i % 3) - 1) * 22;
      const w = 420 + (i % 2) * 80;

      // Ceiling beam + ceiling-mounted web anchor
      this.addCeilingSection(bx - 40, w + 180, 125);
      this.addCeilingAnchor(bx + w * 0.35, 165);
      this.addCeilingAnchor(bx + w + 55, 155);

      // Floor platform
      this.addFactoryPlatform(bx, topY, w, 32, i % 2 === 0 ? 1 : 2);

      // Conveyor belt physically affecting velocity
      if (i % 2 === 0) {
        this.addConveyor(bx + w * 0.5, topY - 12, 192, i % 4 === 0 ? 1 : -1);
      }

      // Rotating fan on back wall
      this.addRotatingFan(bx + w * 0.25, topY - 90);

      // Mechanical press or timed steam burst
      if (i % 3 === 1) {
        this.addMechanicalPress(bx + w * 0.62, topY - 170, 115, 2.9, i * 0.5);
      } else if (i % 3 === 2) {
        this.addSteamHazard(bx + w * 0.48, topY, 2.7, i * 0.4);
      }

      this.addCoinArc(bx + 70, topY - 80, 4, 48);

      // Hazardous liquid pit between interior platforms
      const gap = 150 + (i % 3) * 30;
      this.addLiquidPool(bx + w + gap * 0.5, 560, gap + 60, 48);

      if (i === 7) {
        this.addCheckpoint(bx + 60, topY - 22);
      }
      bx += w + gap;
    }

    // Section B -> C: Exit Factory Door at ~950m
    this.addFactoryPlatform(INTERIOR_END_X - 180, 430, 360, 32, 0);
    this.addFactoryDoor(INTERIOR_END_X - 20, 430, 1);
    this.addCheckpoint(INTERIOR_END_X + 40, 408);

    // ── SECTION C: Industrial Escape (950–1400m) ─────────────────────────────
    let cx = INTERIOR_END_X + 200;
    const goalX = this.startX + TARGET_METERS * PIXELS_PER_METER;
    let idx = 0;
    while (cx < goalX - 520) {
      const topY = 420 + ((idx % 4) - 1) * 26;
      const w = 360 + (idx % 2) * 80;

      if (idx % 3 === 1) {
        // Moving escape platform
        this.addMovingPlatform(cx + w * 0.5, topY, 192, 32, 55, 16, 1.5, idx * 0.6);
        this.addPipeAnchor(cx + w * 0.5, topY - 195);
        this.addCoinArc(cx + w * 0.3, topY - 90, 3, 55);
      } else {
        this.addFactoryBlock(cx, topY, w, 280, idx % 4);
        this.addPipeAnchor(cx + w * 0.5, topY - 195);

        // Faster machinery & factory robots & electric sparks
        if (idx % 2 === 0) {
          this.addRobot(cx + w * 0.55, topY - 28, Math.min(95, w * 0.28), 68 + (idx % 3) * 14);
        }
        if (idx % 4 === 2) {
          this.addElectricHazard(cx + w * 0.35, topY - 22, 2.2, idx * 0.35);
        }
        if (idx % 4 === 0) {
          this.addMechanicalPress(cx + w * 0.72, topY - 165, 110, 2.2, idx * 0.4);
        }
        this.addCoinArc(cx + 60, topY - 70, 4, 48);
      }

      if (idx === 10) {
        this.addCheckpoint(cx + 70, topY - 22);
      }
      cx += w + 165 + (idx % 3) * 30;
      idx += 1;
    }

    // Final Goal Platform at 1400m
    this.addFactoryBlock(goalX - 180, 420, 420, 280, 0);
    this.addPipeAnchor(goalX - 60, 220);
    this.addGoalBeacon(goalX, 420);
  }

  private addFactoryBlock(x: number, topY: number, w: number, h: number, variant: number): void {
    const cx = x + w * 0.5;
    const cy = topY + h * 0.5;
    const body = this.scene.matter.add.rectangle(cx, cy, w, h, {
      isStatic: true,
      friction: 0.9,
      label: 'building',
    });
    this.bodies.push(body);

    const cols = Math.ceil(w / 64);
    const rows = Math.ceil(h / 64);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const frame = r === 0 ? 4 + ((c + variant) % 4) : (c + r + variant) % 4;
        const tile = this.scene.add
          .image(x + c * 64 + 32, topY + r * 64 + 32, 'm07_factory_wall_tiles', frame)
          .setDepth(-2);
        this.visuals.push(tile);
      }
    }
    this.addRoofCap(x, topY, w, variant % 4);
  }

  private addFactoryPlatform(x: number, topY: number, w: number, h: number, frame: number): void {
    const cx = x + w * 0.5;
    const cy = topY + h * 0.5;
    const body = this.scene.matter.add.rectangle(cx, cy, w, h, {
      isStatic: true,
      friction: 0.9,
      label: 'building',
    });
    this.bodies.push(body);
    this.addRoofCap(x, topY, w, frame);
  }

  private addRoofCap(x: number, topY: number, w: number, frame: number): void {
    const count = Math.ceil(w / 64);
    for (let i = 0; i < count; i++) {
      const cap = this.scene.add
        .image(x + i * 64 + 32, topY + 12, 'm07_factory_platform_tiles', frame)
        .setDepth(0);
      this.visuals.push(cap);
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
    const sprite = this.scene.add
      .image(cx, cy, 'm07_factory_platform_tiles', 1)
      .setDisplaySize(w, h)
      .setDepth(2);
    const body = this.scene.matter.add.rectangle(cx, cy, w, h, {
      isStatic: true,
      friction: 0.95,
      label: 'building',
    });
    this.visuals.push(sprite);
    this.bodies.push(body);
    this.movingPlatforms.push({
      sprite,
      body,
      originX: cx,
      originY: cy,
      ampX,
      ampY,
      speed,
      phase,
      w,
      h,
      vx: 0,
      vy: 0,
    });
  }

  private addCeilingSection(x: number, w: number, ceilingY: number): void {
    const count = Math.ceil(w / 64);
    for (let i = 0; i < count; i++) {
      const beam = this.scene.add
        .image(x + i * 64 + 32, ceilingY, 'm07_pipe_tiles', i % 2 === 0 ? 0 : 3)
        .setDepth(-1);
      this.visuals.push(beam);
    }
  }

  private addCeilingAnchor(x: number, y: number): void {
    const hook = this.scene.add.image(x, y - 16, 'm07_pipe_tiles', 2).setScale(0.75).setDepth(3);
    const dot = this.scene.add.circle(x, y, 5, 0xfbbf24).setDepth(4);
    this.visuals.push(hook, dot);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addPipeAnchor(x: number, y: number): void {
    const pipe = this.scene.add.image(x, y, 'm07_pipe_tiles', 0).setDepth(2);
    const joint = this.scene.add.image(x, y, 'm07_pipe_tiles', 4).setScale(0.8).setDepth(3);
    this.visuals.push(pipe, joint);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addSmokestack(x: number, roofY: number, height: number): void {
    const stack = this.scene.add
      .rectangle(x, roofY - height * 0.5, 36, height, 0x374151)
      .setStrokeStyle(2, 0x111827)
      .setDepth(-3);
    const rim = this.scene.add.rectangle(x, roofY - height, 44, 10, 0xd97706).setDepth(-2);
    const smoke = this.scene.add.sprite(x, roofY - height - 22, 'm07_smoke').setScale(1.3).setDepth(1);
    smoke.play('m07_smoke_anim');
    this.visuals.push(stack, rim, smoke);
  }

  private addConveyor(cx: number, y: number, w: number, dir: 1 | -1): void {
    const count = Math.max(1, Math.round(w / 64));
    for (let i = 0; i < count; i++) {
      const segX = cx - (count * 64) / 2 + i * 64 + 32;
      const sprite = this.scene.add.sprite(segX, y, 'm07_conveyor_belt').setDepth(2);
      sprite.setFlipX(dir < 0);
      sprite.play('m07_conveyor_anim');
      this.visuals.push(sprite);
      this.conveyors.push({ sprite, x: segX, y, w: 64, h: 32, dir, pushSpeed: 4.4 });
    }
  }

  private addRotatingFan(x: number, y: number): void {
    const fan = this.scene.add.sprite(x, y, 'm07_rotating_fan').setDepth(-4);
    fan.play('m07_fan_spin');
    this.visuals.push(fan);
  }

  private addMechanicalPress(x: number, topY: number, travel: number, cycleSec: number, phase: number): void {
    const base = this.scene.add.image(x, topY, 'm07_mechanical_press', 0).setDepth(3);
    const piston = this.scene.add.image(x, topY + 46, 'm07_mechanical_press', 1).setDepth(2);
    const warnLight = this.scene.add.rectangle(x, topY - 22, 14, 8, 0xf59e0b).setDepth(4).setVisible(false);
    this.visuals.push(base, piston, warnLight);
    this.presses.push({ base, piston, warnLight, x, topY, travel, cycleSec, phase, pistonY: topY + 46 });
  }

  private addSteamHazard(x: number, roofY: number, cycleSec: number, phase: number): void {
    const vent = this.scene.add.image(x, roofY - 18, 'm07_steam_vent').setDepth(2);
    const warnGlow = this.scene.add.rectangle(x, roofY - 30, 32, 10, 0xf59e0b, 0.75).setDepth(3).setVisible(false);
    const burst = this.scene.add.sprite(x, roofY - 58, 'm07_steam_burst').setDepth(5).setVisible(false);
    this.visuals.push(vent, warnGlow, burst);
    this.steamHazards.push({ vent, burst, warnGlow, x, y: roofY - 24, cycleSec, phase, active: false });
  }

  private addElectricHazard(x: number, y: number, cycleSec: number, phase: number): void {
    const box = this.scene.add.image(x, y + 12, 'm07_industrial_props', 2).setDepth(2);
    const warnRect = this.scene.add.rectangle(x, y - 4, 28, 28, 0xfbbf24, 0.45).setDepth(4).setVisible(false);
    const spark = this.scene.add.sprite(x, y - 6, 'm07_electric_spark').setDepth(5).setVisible(false);
    spark.play('m07_spark_anim');
    this.visuals.push(box, warnRect, spark);
    this.electricHazards.push({ spark, warnRect, x, y: y - 6, cycleSec, phase, active: false });
  }

  private addRobot(x: number, y: number, spanX: number, speed: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm07_robot_walk').setDepth(4);
    sprite.play('m07_robot_anim');
    this.visuals.push(sprite);
    this.robots.push({ sprite, originX: x, originY: y, spanX, speed, dir: 1, destroyed: false });
  }

  private addLiquidPool(cx: number, y: number, w: number, h: number): void {
    const count = Math.max(1, Math.ceil(w / 64));
    for (let i = 0; i < count; i++) {
      const sx = cx - (count * 64) / 2 + i * 64 + 32;
      const liq = this.scene.add.sprite(sx, y, 'm07_hazard_liquid').setDepth(4);
      liq.play('m07_liquid_anim');
      this.visuals.push(liq);
    }
    this.liquidPools.push({ x: cx, y, w, h });
  }

  private addFactoryDoor(x: number, roofY: number, frame: number): void {
    const door = this.scene.add.image(x, roofY - 48, 'm07_factory_door', frame).setDepth(-1);
    this.visuals.push(door);
  }

  private addProp(x: number, roofY: number, frame: number): void {
    const prop = this.scene.add.image(x, roofY - 22, 'm07_industrial_props', frame).setDepth(1);
    this.visuals.push(prop);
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

  private addCheckpoint(x: number, y: number): void {
    const sprite = this.scene.add.image(x, y, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0xfbbf24);
    this.checkpoints.push({ x, y, sprite, activated: false });
  }

  private addGoalBeacon(x: number, roofY: number): void {
    const c = this.scene.add.container(x, roofY - 48).setDepth(6);
    const pillar = this.scene.add.rectangle(0, 12, 22, 64, 0xf59e0b).setStrokeStyle(2, 0x111827);
    const label = this.scene.add.bitmapText(0, -34, 'font', 'EXIT 1400M').setOrigin(0.5).setScale(0.75).setTint(0xfde047);
    c.add([pillar, label]);
    this.goalMarker = { x, y: roofY - 48, visual: c };
  }
}
