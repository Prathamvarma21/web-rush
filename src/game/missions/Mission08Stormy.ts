import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface SwingingCable {
  pivotX: number;
  pivotY: number;
  length: number;
  maxAngle: number;
  speed: number;
  phase: number;
  endSprite: Phaser.GameObjects.Image;
  ropeGfx: Phaser.GameObjects.Graphics;
  anchor: WebAnchor;
}

interface UnstableAnchor {
  sprite: Phaser.GameObjects.Image;
  warn: Phaser.GameObjects.Sprite;
  baseX: number;
  baseY: number;
  anchor: WebAnchor;
  state: 'ready' | 'shaking' | 'broken';
  timer: number;
}

interface LightningZone {
  x: number;
  topY: number;
  bottomY: number;
  cycleSec: number;
  phase: number;
  warnMarker: Phaser.GameObjects.Sprite;
  warnBeam: Phaser.GameObjects.Rectangle;
  bolt: Phaser.GameObjects.Sprite;
  active: boolean;
}

interface ElectricalHazard {
  x: number;
  y: number;
  cycleSec: number;
  phase: number;
  warn: Phaser.GameObjects.Sprite;
  spark: Phaser.GameObjects.Sprite;
  active: boolean;
}

interface PuddleZone {
  x: number;
  y: number;
  w: number;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 1600;

/**
 * Mission 08: STORMY SKYLINE (1600m)
 * - Dynamic storm weather (clouds, diagonal rain, wind streaks, lightning flashes)
 * - Changing horizontal wind forces across 3 progressively harder sections
 * - Reduced rooftop friction + slippery puddle surfaces with water splash landings
 * - Swinging cables (engine-drawn ropes + moving anchors) & unstable shaking antennas
 * - Timed electrical hazards & lightning strike zones with clear warning markers
 * - Respects reducedFlash and reducedShake accessibility settings
 */
export class Mission08Stormy {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly cloudFar: Phaser.GameObjects.TileSprite;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly bgNear: Phaser.GameObjects.TileSprite;
  private readonly cloudNear: Phaser.GameObjects.TileSprite;
  private readonly rainOverlay: Phaser.GameObjects.TileSprite;
  private readonly windStreaks: Phaser.GameObjects.TileSprite;
  private readonly flashOverlay: Phaser.GameObjects.Rectangle;

  private readonly staticAnchors: WebAnchor[] = [];
  private readonly activeAnchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];

  private readonly cables: SwingingCable[] = [];
  private readonly unstableAnchors: UnstableAnchor[] = [];
  private readonly lightningZones: LightningZone[] = [];
  private readonly electricalHazards: ElectricalHazard[] = [];
  private readonly puddles: PuddleZone[] = [];
  private readonly splashPool: Phaser.GameObjects.Sprite[] = [];

  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;
  private prevGrounded = false;
  private reducedFlash = false;

  constructor(scene: Phaser.Scene, reducedFlash = false) {
    this.scene = scene;
    this.reducedFlash = reducedFlash;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm08_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-42);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    this.cloudFar = scene.add
      .tileSprite(0, 0, w, Math.round(h * 0.65), 'm08_storm_cloud_far')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-36)
      .setAlpha(0.85);
    this.cloudFar.tileScaleX = 0.7;

    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm08_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm08_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm08_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

    this.cloudNear = scene.add
      .tileSprite(0, 0, w, Math.round(h * 0.36), 'm08_storm_cloud_near')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-6)
      .setAlpha(0.75);
    this.cloudNear.tileScaleX = 0.75;

    this.rainOverlay = scene.add
      .tileSprite(0, 0, w, h, 'm08_rain_overlay')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(45)
      .setAlpha(0.55);

    this.windStreaks = scene.add
      .tileSprite(0, Math.round(h * 0.25), w, Math.round(h * 0.5), 'm08_wind_streaks')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(44)
      .setAlpha(0.45);

    this.flashOverlay = scene.add
      .rectangle(w * 0.5, h * 0.5, w, h, 0xe8f8ff, 0)
      .setScrollFactor(0)
      .setDepth(46);

    for (let i = 0; i < 6; i++) {
      const sp = scene.add.sprite(-200, -200, 'm08_water_splash').setDepth(8).setVisible(false);
      this.splashPool.push(sp);
    }

    this.buildCourse();
    this.rebuildActiveAnchors();
  }

  getStartingHeroPos(): { x: number; y: number } {
    return { x: this.startX, y: 390 };
  }

  getAnchors(): readonly WebAnchor[] {
    return this.activeAnchors;
  }

  ensureGeneratedUntil(_targetX: number): void {}
  pruneBehind(_minX: number): void {}

  resize(w: number, h: number): void {
    this.sky.setSize(w, h);
    this.sky.tileScaleY = h / 1024;
    this.cloudFar.setSize(w, Math.round(h * 0.65));
    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);
    this.bgFar.setPosition(0, h - farH).setSize(w, farH);
    this.bgFar.tileScaleY = farH / 512;
    this.bgMid.setPosition(0, h - midH).setSize(w, midH);
    this.bgMid.tileScaleY = midH / 512;
    this.bgNear.setPosition(0, h - nearH).setSize(w, nearH);
    this.bgNear.tileScaleY = nearH / 512;
    this.cloudNear.setSize(w, Math.round(h * 0.36));
    this.rainOverlay.setSize(w, h);
    this.windStreaks.setPosition(0, Math.round(h * 0.25)).setSize(w, Math.round(h * 0.5));
    this.flashOverlay.setPosition(w * 0.5, h * 0.5).setSize(w, h);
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
    attachedAnchor: { x: number; y: number } | null,
    onBreakAnchor: () => void,
    onHeroHit: (died: boolean, strongShake: boolean) => void,
  ): void {
    const dt = dtMs / 1000;
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;
    const distMeters = Math.max(0, (hx - this.startX) / PIXELS_PER_METER);

    // Progressive wind strength across 3 sections: A (0-520m), B (520-1080m), C (1080-1600m)
    const sectionFactor = distMeters < 520 ? 0.55 : distMeters < 1080 ? 1.0 : 1.45;
    const windDir = Math.sin(timeSec * 0.75) >= -0.15 ? 1 : -1;
    const windStrength = (0.35 + 0.65 * Math.abs(Math.sin(timeSec * 0.75))) * sectionFactor * windDir;

    // Animate weather layers
    this.cloudFar.tilePositionX += dt * (18 + windStrength * 18);
    this.cloudNear.tilePositionX += dt * (34 + windStrength * 32);
    this.bgFar.tilePositionX = camScrollX * 0.14;
    this.bgMid.tilePositionX = camScrollX * 0.34;
    this.bgNear.tilePositionX = camScrollX * 0.56;
    this.rainOverlay.tilePositionX += dt * (110 + windStrength * 90);
    this.rainOverlay.tilePositionY -= dt * 360;
    this.windStreaks.tilePositionX -= dt * (140 + windStrength * 180);
    this.windStreaks.setAlpha(0.25 + Math.min(0.55, Math.abs(windStrength) * 0.35));

    if (this.flashOverlay.alpha > 0) {
      this.flashOverlay.setAlpha(Math.max(0, this.flashOverlay.alpha - dt * 3.5));
    }

    const MatterBody = (Phaser.Physics.Matter as unknown as {
      Matter: {
        Body: {
          setVelocity: (b: MatterJS.BodyType, vel: { x: number; y: number }) => void;
        };
      };
    }).Matter.Body;

    // 1. Mission-only wind force & slippery puddle landing
    const grounded = hero.isGrounded();
    if (!hero.isDead()) {
      if (!grounded) {
        MatterBody.setVelocity(hero.body, {
          x: Phaser.Math.Clamp(hero.body.velocity.x + windStrength * dt * 3.2, -13, 13),
          y: hero.body.velocity.y,
        });
      } else {
        // Slippery puddles boost horizontal slide
        for (const p of this.puddles) {
          if (Math.abs(hx - p.x) <= p.w * 0.5 && Math.abs(hy - p.y) <= 28) {
            MatterBody.setVelocity(hero.body, {
              x: Phaser.Math.Clamp(hero.body.velocity.x * 1.03, -11, 11),
              y: hero.body.velocity.y,
            });
            break;
          }
        }
      }

      // Landing water splash
      if (grounded && !this.prevGrounded) {
        this.spawnSplash(hx, hy + 14);
      }
    }
    this.prevGrounded = grounded;

    // 2. Swinging cables update moving anchors & draw ropes
    for (const c of this.cables) {
      const ang = Math.sin(timeSec * c.speed + c.phase) * c.maxAngle;
      const ex = c.pivotX + Math.sin(ang) * c.length;
      const ey = c.pivotY + Math.cos(ang) * c.length;
      c.anchor.x = ex;
      c.anchor.y = ey;
      c.endSprite.setPosition(ex, ey).setRotation(-ang);
      c.ropeGfx.clear();
      c.ropeGfx.lineStyle(3, 0x94a3b8, 1);
      c.ropeGfx.lineBetween(c.pivotX, c.pivotY, ex, ey);
    }

    // 3. Unstable web anchors (shake & flash before breaking, then respawn)
    let anchorListDirty = false;
    for (const u of this.unstableAnchors) {
      if (u.state === 'ready') {
        if (
          attachedAnchor &&
          Math.abs(attachedAnchor.x - u.anchor.x) < 12 &&
          Math.abs(attachedAnchor.y - u.anchor.y) < 12
        ) {
          u.state = 'shaking';
          u.timer = 0.95;
          u.warn.setVisible(true);
        }
      } else if (u.state === 'shaking') {
        u.timer -= dt;
        u.sprite.setX(u.baseX + Math.sin(timeSec * 55) * 4);
        u.sprite.setTint(Math.floor(timeSec * 16) % 2 === 0 ? 0xffbe2e : 0xffffff);
        if (u.timer <= 0) {
          u.state = 'broken';
          u.timer = 2.2;
          u.sprite.setVisible(false).setX(u.baseX).clearTint();
          u.warn.setVisible(false);
          anchorListDirty = true;
          if (
            attachedAnchor &&
            Math.abs(attachedAnchor.x - u.anchor.x) < 12 &&
            Math.abs(attachedAnchor.y - u.anchor.y) < 12
          ) {
            onBreakAnchor();
          }
        }
      } else {
        u.timer -= dt;
        if (u.timer <= 0) {
          u.state = 'ready';
          u.sprite.setVisible(true);
          anchorListDirty = true;
        }
      }
    }
    if (anchorListDirty) {
      this.rebuildActiveAnchors();
    }

    // 4. Lightning strike zones with clear warning before strike
    for (const lz of this.lightningZones) {
      const t = ((timeSec + lz.phase) % lz.cycleSec) / lz.cycleSec;
      const warning = t >= 0.5 && t < 0.72;
      const active = t >= 0.72 && t < 0.88;
      lz.warnMarker.setVisible(warning);
      lz.warnBeam.setVisible(warning);
      if (warning) {
        lz.warnBeam.setAlpha(0.18 + 0.14 * Math.sin(timeSec * 24));
      }
      if (active && !lz.active) {
        lz.active = true;
        lz.bolt.setVisible(true);
        lz.bolt.play('m08_lightning_anim', true);
        if (!this.reducedFlash) {
          this.flashOverlay.setAlpha(0.45);
        }
      } else if (!active && lz.active) {
        lz.active = false;
        lz.bolt.setVisible(false);
      }

      if (active && !hero.isDead()) {
        if (Math.abs(hx - lz.x) < 26 && hy >= lz.topY && hy <= lz.bottomY) {
          const knock = hx < lz.x ? -5.5 : 5.5;
          const died = hero.takeDamage(28, knock);
          onHeroHit(died, true);
        }
      }
    }

    // 5. Electrical box spark hazards
    for (const eh of this.electricalHazards) {
      const t = ((timeSec + eh.phase) % eh.cycleSec) / eh.cycleSec;
      const warning = t >= 0.45 && t < 0.62;
      const active = t >= 0.62 && t < 0.92;
      eh.warn.setVisible(warning);
      eh.active = active;
      eh.spark.setVisible(active);
      if (active && !hero.isDead()) {
        if (Math.abs(hx - eh.x) < 24 && Math.abs(hy - eh.y) < 24) {
          const knock = hx < eh.x ? -5 : 5;
          const died = hero.takeDamage(22, knock);
          onHeroHit(died, false);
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
        cp.sprite.setTint(0x64f4ff);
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
    for (const sp of this.splashPool) sp.destroy();
    this.splashPool.length = 0;
    this.sky.destroy();
    this.cloudFar.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.bgNear.destroy();
    this.cloudNear.destroy();
    this.rainOverlay.destroy();
    this.windStreaks.destroy();
    this.flashOverlay.destroy();
    this.goalMarker?.visual.destroy();
    this.goalMarker = null;
  }

  private spawnSplash(x: number, y: number): void {
    const sp = this.splashPool.find((s) => !s.visible) ?? this.splashPool[0];
    if (!sp) return;
    sp.setPosition(x, y).setVisible(true);
    sp.play('m08_splash_anim', true);
    sp.once('animationcomplete', () => sp.setVisible(false));
  }

  private rebuildActiveAnchors(): void {
    this.activeAnchors.length = 0;
    for (const a of this.staticAnchors) this.activeAnchors.push(a);
    for (const c of this.cables) this.activeAnchors.push(c.anchor);
    for (const u of this.unstableAnchors) {
      if (u.state !== 'broken') this.activeAnchors.push(u.anchor);
    }
  }

  private buildCourse(): void {
    // Starting wet rooftop
    this.addStormBuilding(40, 440, 440, 260, 'brick');
    this.addPuddle(260, 440, 96);
    this.addCoinArc(310, 365, 4, 48);

    // ── SECTION A (0–520m): Wet rooftops, puddles, first antennas & electrical boxes ──
    let curX = 620;
    const goalX = this.startX + TARGET_METERS * PIXELS_PER_METER;
    let idx = 0;
    while (curX < goalX - 520) {
      const distM = (curX - this.startX) / PIXELS_PER_METER;
      const inA = distM < 520;
      const inB = distM >= 520 && distM < 1080;

      const style: 'brick' | 'glass' = idx % 2 === 0 ? 'brick' : 'glass';
      const w = inA ? 320 + (idx % 3) * 48 : inB ? 256 + (idx % 2) * 64 : 224 + (idx % 2) * 64;
      const topY = 410 + ((idx % 4) - 1) * 26;

      this.addStormBuilding(curX, topY, w, 280, style);
      this.addPuddle(curX + w * 0.45, topY, 80);

      if (idx % 3 === 1) {
        this.addDamageProp(curX + 60, topY, idx % 4);
      }
      if (idx % 2 === 0) {
        this.addElectricalHazard(curX + w * 0.65, topY - 22, inA ? 3.2 : 2.5, idx * 0.4);
      }

      // Gap anchor: Section A uses static/unstable antennas; Section B & C add swinging cables
      const gap = inA ? 140 + (idx % 3) * 28 : inB ? 175 + (idx % 3) * 32 : 200 + (idx % 3) * 30;
      const anchorX = curX + w + gap * 0.5;
      if ((inB || distM >= 1080) && idx % 2 === 1) {
        this.addSwingingCable(anchorX, 130, 125, 0.55, 2.0, idx * 0.7);
      } else if (idx % 3 === 2) {
        this.addUnstableAntenna(curX + w - 42, topY);
        this.addStaticAnchor(anchorX + 20, topY - 190);
      } else {
        this.addStaticAnchor(anchorX, topY - 195);
      }

      // Lightning strike zones in Section B and C
      if (!inA && idx % 3 === 0) {
        this.addLightningZone(curX + w * 0.35, topY - 260, topY, inB ? 3.4 : 2.6, idx * 0.55);
      }

      this.addCoinArc(curX + w * 0.5, topY - 85, 4, 46);

      if (idx === 5 || idx === 11 || idx === 18 || idx === 25 || idx === 32) {
        this.addCheckpoint(curX + 70, topY - 22);
      }

      curX += w + gap;
      idx += 1;
    }

    // Final Goal Platform at 1600m
    this.addStormBuilding(goalX - 180, 420, 420, 280, 'glass');
    this.addStaticAnchor(goalX - 60, 220);
    this.addGoalBeacon(goalX, 420);
  }

  private addStormBuilding(x: number, topY: number, w: number, h: number, style: 'brick' | 'glass'): void {
    const cx = x + w * 0.5;
    const cy = topY + h * 0.5;
    // Reduced rooftop friction for Mission 08 wet surfaces
    const body = this.scene.matter.add.rectangle(cx, cy, w, h, {
      isStatic: true,
      friction: 0.08,
      label: 'building',
    });
    this.bodies.push(body);

    const key = style === 'brick' ? 'm08_wet_brick_tiles' : 'm08_wet_glass_tiles';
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

  private addPuddle(x: number, roofY: number, w: number): void {
    const p = this.scene.add.image(x, roofY - 4, 'm08_rooftop_puddle').setDisplaySize(w, 12).setDepth(1);
    this.visuals.push(p);
    this.puddles.push({ x, y: roofY, w });
  }

  private addDamageProp(x: number, roofY: number, frame: number): void {
    const img = this.scene.add.image(x, roofY - 20, 'm08_rooftop_damage', frame).setDepth(1);
    this.visuals.push(img);
  }

  private addStaticAnchor(x: number, y: number): void {
    const node = this.scene.add.circle(x, y, 5, 0x8ce6ff).setDepth(4);
    this.visuals.push(node);
    this.staticAnchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addUnstableAntenna(x: number, roofY: number): void {
    const sprite = this.scene.add.image(x, roofY - 46, 'm08_damaged_antenna').setDepth(2);
    const warn = this.scene.add.sprite(x, roofY - 96, 'm08_warning_marker').setDepth(5).setVisible(false);
    warn.play('m08_warn_anim');
    this.visuals.push(sprite, warn);
    const anchor: WebAnchor = { buildingId: this.nextAnchorGroupId++, x: x + 10, y: roofY - 82 };
    this.unstableAnchors.push({
      sprite,
      warn,
      baseX: x,
      baseY: roofY - 46,
      anchor,
      state: 'ready',
      timer: 0,
    });
  }

  private addSwingingCable(
    pivotX: number,
    pivotY: number,
    length: number,
    maxAngle: number,
    speed: number,
    phase: number,
  ): void {
    const ropeGfx = this.scene.add.graphics().setDepth(3);
    const endSprite = this.scene.add.image(pivotX, pivotY + length, 'm08_swinging_cable').setDepth(4);
    this.visuals.push(ropeGfx, endSprite);
    const anchor: WebAnchor = { buildingId: this.nextAnchorGroupId++, x: pivotX, y: pivotY + length };
    this.cables.push({ pivotX, pivotY, length, maxAngle, speed, phase, endSprite, ropeGfx, anchor });
  }

  private addLightningZone(x: number, topY: number, bottomY: number, cycleSec: number, phase: number): void {
    const h = bottomY - topY;
    const warnMarker = this.scene.add.sprite(x, bottomY - 26, 'm08_warning_marker').setDepth(6).setVisible(false);
    warnMarker.play('m08_warn_anim');
    const warnBeam = this.scene.add
      .rectangle(x, topY + h * 0.5, 24, h, 0x88dcff, 0.22)
      .setDepth(5)
      .setVisible(false);
    const bolt = this.scene.add
      .sprite(x, topY + h * 0.5, 'm08_lightning')
      .setDisplaySize(64, h)
      .setDepth(7)
      .setVisible(false);
    this.visuals.push(warnMarker, warnBeam, bolt);
    this.lightningZones.push({ x, topY, bottomY, cycleSec, phase, warnMarker, warnBeam, bolt, active: false });
  }

  private addElectricalHazard(x: number, y: number, cycleSec: number, phase: number): void {
    const box = this.scene.add.image(x, y + 6, 'm08_electrical_box').setDepth(2);
    const warn = this.scene.add.sprite(x, y - 28, 'm08_warning_marker').setDepth(5).setVisible(false);
    warn.play('m08_warn_anim');
    const spark = this.scene.add.sprite(x, y - 6, 'm08_electrical_sparks').setDepth(6).setVisible(false);
    spark.play('m08_spark_anim');
    this.visuals.push(box, warn, spark);
    this.electricalHazards.push({ x, y: y - 6, cycleSec, phase, warn, spark, active: false });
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
    const sprite = this.scene.add.image(x, y, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0x38f2ff);
    this.checkpoints.push({ x, y, sprite, activated: false });
  }

  private addGoalBeacon(x: number, roofY: number): void {
    const c = this.scene.add.container(x, roofY - 48).setDepth(6);
    const pillar = this.scene.add.rectangle(0, 12, 22, 64, 0x64f4ff).setStrokeStyle(2, 0x0b101c);
    const label = this.scene.add.bitmapText(0, -34, 'font', 'EXIT 1600M').setOrigin(0.5).setScale(0.75).setTint(0x8ce6ff);
    c.add([pillar, label]);
    this.goalMarker = { x, y: roofY - 48, visual: c };
  }
}
