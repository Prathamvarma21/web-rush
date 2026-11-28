import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface SweepingDetector {
  kind: 'camera' | 'searchlight';
  head: Phaser.GameObjects.Image;
  cone: Phaser.GameObjects.Triangle;
  warnIcon: Phaser.GameObjects.Image;
  x: number;
  y: number;
  baseAngle: number;
  amp: number;
  speed: number;
  phase: number;
  range: number;
  halfFov: number;
}

interface LaserBarrier {
  beam: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  height: number;
  phase: number;
  active: boolean;
}

interface SecurityGate {
  sprite: Phaser.GameObjects.Image;
  body: MatterJS.BodyType;
  x: number;
  y: number;
  phase: number;
  open: boolean;
}

interface MidnightDrone {
  sprite: Phaser.GameObjects.Sprite;
  originX: number;
  originY: number;
  spanX: number;
  speed: number;
  dir: 1 | -1;
  phase: number;
  destroyed: boolean;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 1200;

/**
 * Mission 06: MIDNIGHT CITY (1200m stealth-focused nighttime mission)
 * - Rotating security cameras & searchlights with visible detection cones
 * - Gradual Alert Meter (0-100%) instead of instant damage; safe areas cool down alert
 * - Alarm activation at 100% alert spawns extra patrol drones & speeds patrols
 * - Timed laser barriers, opening/closing security gates & high-risk coin routes
 */
export class Mission06Midnight {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly moon: Phaser.GameObjects.Image;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly bgNear: Phaser.GameObjects.TileSprite;

  private readonly alertBarBg: Phaser.GameObjects.Rectangle;
  private readonly alertBarFill: Phaser.GameObjects.Rectangle;
  private readonly alertLabel: Phaser.GameObjects.BitmapText;

  private readonly anchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];
  private readonly detectors: SweepingDetector[] = [];
  private readonly lasers: LaserBarrier[] = [];
  private readonly gates: SecurityGate[] = [];
  private readonly alarms: Phaser.GameObjects.Sprite[] = [];
  private readonly drones: MidnightDrone[] = [];

  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;
  private alertPct = 0;
  private alarmActive = false;
  private alarmCooldownMs = 0;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm06_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-42);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    this.moon = scene.add.image(w - 58, 92, 'm06_moon').setScrollFactor(0).setDepth(-38).setScale(0.7);

    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm06_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm06_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm06_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

    // Stealth Alert Meter in top HUD area (Mission 06 only)
    this.alertBarBg = scene.add.rectangle(w / 2, 72, 110, 10, 0x0d122c, 0.88).setStrokeStyle(1, 0x38f2ff).setScrollFactor(0).setDepth(96);
    this.alertBarFill = scene.add.rectangle(w / 2 - 53, 72, 2, 6, 0x38f2ff).setOrigin(0, 0.5).setScrollFactor(0).setDepth(97);
    this.alertLabel = scene.add.bitmapText(w / 2, 60, 'font', 'STEALTH: SAFE').setOrigin(0.5).setScale(0.7).setTint(0x38f2ff).setScrollFactor(0).setDepth(97);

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
    this.moon.setPosition(w - 58, 92);
    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);
    this.bgFar.setPosition(0, h - farH).setSize(w, farH);
    this.bgFar.tileScaleY = farH / 512;
    this.bgMid.setPosition(0, h - midH).setSize(w, midH);
    this.bgMid.tileScaleY = midH / 512;
    this.bgNear.setPosition(0, h - nearH).setSize(w, nearH);
    this.bgNear.tileScaleY = nearH / 512;
    this.alertBarBg.setPosition(w / 2, 72);
    this.alertBarFill.setPosition(w / 2 - 53, 72);
    this.alertLabel.setPosition(w / 2, 60);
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
    this.bgFar.tilePositionX = camScrollX * 0.14;
    this.bgMid.tilePositionX = camScrollX * 0.34;
    this.bgNear.tilePositionX = camScrollX * 0.56;

    const MatterBody = (Phaser.Physics.Matter as unknown as {
      Matter: { Body: { setPosition: (b: MatterJS.BodyType, pos: { x: number; y: number }) => void } };
    }).Matter.Body;

    // 1. Rotating cameras & searchlights detection
    let detectedNow = false;
    for (const det of this.detectors) {
      const ang = det.baseAngle + Math.sin(timeSec * det.speed + det.phase) * det.amp;
      det.head.setRotation(ang - Math.PI / 2);
      const tx = det.x + Math.cos(ang) * det.range;
      const ty = det.y + Math.sin(ang) * det.range;
      const spread = Math.tan(det.halfFov) * det.range;
      const perpX = -Math.sin(ang) * spread;
      const perpY = Math.cos(ang) * spread;
      det.cone.setTo(det.x, det.y, tx + perpX, ty + perpY, tx - perpX, ty - perpY);

      const dx = hero.sprite.x - det.x;
      const dy = hero.sprite.y - det.y;
      const dist = Math.hypot(dx, dy);
      let inCone = false;
      if (!hero.isDead() && dist <= det.range) {
        const diff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - ang));
        if (diff <= det.halfFov) inCone = true;
      }
      det.warnIcon.setVisible(inCone).setFrame(this.alarmActive ? 1 : 0);
      det.cone.setFillStyle(inCone || this.alarmActive ? 0xff384c : 0x38f2ff, inCone ? 0.28 : 0.14);
      if (inCone) detectedNow = true;
    }

    // Update Alert Meter
    if (detectedNow) {
      this.alertPct = Math.min(100, this.alertPct + 42 * dt);
      if (this.alertPct >= 100 && !this.alarmActive) {
        this.triggerAlarm(hero.sprite.x);
      }
    } else {
      this.alertPct = Math.max(0, this.alertPct - 20 * dt);
      if (this.alarmActive) {
        this.alarmCooldownMs -= dtMs;
        if (this.alarmCooldownMs <= 0 && this.alertPct < 35) {
          this.alarmActive = false;
          for (const a of this.alarms) a.stop().setFrame(0);
        }
      }
    }

    this.alertBarFill.width = Math.max(2, Math.round(106 * (this.alertPct / 100)));
    const alertCol = this.alarmActive ? 0xff384c : this.alertPct > 50 ? 0xffb838 : 0x38f2ff;
    this.alertBarFill.setFillStyle(alertCol);
    this.alertLabel
      .setText(this.alarmActive ? 'ALARM! EVADE!' : `ALERT: ${Math.round(this.alertPct)}%`)
      .setTint(alertCol);

    // 2. Timed laser barriers
    for (const lz of this.lasers) {
      const cycle = (timeSec * 0.8 + lz.phase) % 3.2;
      lz.active = cycle < 1.8;
      lz.beam.setVisible(lz.active);
      if (
        lz.active &&
        !hero.isDead() &&
        Math.abs(hero.sprite.x - lz.x) < 12 &&
        hero.sprite.y >= lz.y - lz.height / 2 &&
        hero.sprite.y <= lz.y + lz.height / 2
      ) {
        const died = hero.takeDamage(34, -4.0);
        onHeroHit(died);
      }
    }

    // 3. Timed security gates
    for (const g of this.gates) {
      const cycle = (timeSec * 0.65 + g.phase) % 3.4;
      const nowOpen = cycle < 2.0;
      if (nowOpen !== g.open) {
        g.open = nowOpen;
        g.sprite.setFrame(nowOpen ? 1 : 0);
        MatterBody.setPosition(g.body, { x: g.x, y: nowOpen ? 2400 : g.y });
      }
    }

    // 4. Patrol drones (faster when alarm is active)
    const speedMult = this.alarmActive ? 1.45 : 1.0;
    for (const d of this.drones) {
      if (d.destroyed) continue;
      d.sprite.x += d.dir * d.speed * speedMult * dt;
      if (d.sprite.x <= d.originX - d.spanX) {
        d.sprite.x = d.originX - d.spanX;
        d.dir = 1;
      } else if (d.sprite.x >= d.originX + d.spanX) {
        d.sprite.x = d.originX + d.spanX;
        d.dir = -1;
      }
      d.sprite.y = d.originY + Math.sin(timeSec * 2.8 + d.phase) * 10;
      d.sprite.setFlipX(d.dir > 0);

      if (!hero.isDead() && Phaser.Math.Distance.Between(hero.sprite.x, hero.sprite.y, d.sprite.x, d.sprite.y) <= 22) {
        if (hero.body.velocity.y > 1.2 && hero.sprite.y < d.sprite.y - 2) {
          d.destroyed = true;
          d.sprite.destroy();
          hero.sprite.setVelocityY(-7.2);
          onDroneStomp(d.sprite.x, d.sprite.y);
        } else {
          const died = hero.takeDamage(34, hero.sprite.x < d.sprite.x ? -4.2 : 4.2);
          onHeroHit(died);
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
      if (Phaser.Math.Distance.Between(heroX, heroY, c.sprite.x, c.sprite.y) <= 26) {
        c.collected = true;
        c.sprite.setVisible(false);
        onCollect(c.kind, c.sprite.x, c.sprite.y);
      }
    }
    for (const cp of this.checkpoints) {
      if (!cp.activated && heroX >= cp.x - 16) {
        cp.activated = true;
        cp.sprite.setTint(0x68ff9a);
        this.alertPct = Math.max(0, this.alertPct - 45);
        onCheckpoint(cp.x, cp.y);
      }
    }
    if (this.goalMarker && heroX >= this.goalMarker.x - 24 && Math.abs(heroY - this.goalMarker.y) < 170) {
      onGoal();
    }
  }

  destroy(): void {
    this.sky.destroy();
    this.moon.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.bgNear.destroy();
    this.alertBarBg.destroy();
    this.alertBarFill.destroy();
    this.alertLabel.destroy();
    for (const v of this.visuals) v.destroy();
    for (const c of this.collectibles) c.sprite.destroy();
    for (const cp of this.checkpoints) cp.sprite.destroy();
    for (const det of this.detectors) {
      det.head.destroy();
      det.cone.destroy();
      det.warnIcon.destroy();
    }
    for (const lz of this.lasers) lz.beam.destroy();
    for (const a of this.alarms) a.destroy();
    for (const d of this.drones) {
      if (!d.destroyed) d.sprite.destroy();
    }
    const world = this.scene.matter?.world as (Phaser.Physics.Matter.World & { localWorld?: unknown }) | undefined;
    const canRemove = Boolean(world && world.localWorld);
    for (const g of this.gates) {
      g.sprite.destroy();
      if (canRemove) world!.remove(g.body);
    }
    if (canRemove) {
      for (const b of this.bodies) world!.remove(b);
    }
    this.goalMarker?.visual.destroy();
  }

  private triggerAlarm(heroX: number): void {
    this.alarmActive = true;
    this.alarmCooldownMs = 6500;
    for (const a of this.alarms) a.play('m06_alarm_flash');
    this.spawnDrone(heroX + 240, 290, 120, 88);
  }

  private buildCourse(): void {
    // 1200m course across dark brick & neon glass rooftops with stealth cover, cameras, searchlights, lasers & gates
    this.addBuilding(20, 430, 320, 'brick', true);
    this.addSearchlight(250, 430);

    let x = 440;
    for (let seg = 0; seg < 27; seg++) {
      const style = seg % 2 === 0 ? 'glass' : 'brick';
      const w = seg % 3 === 0 ? 320 : 256;
      const roofY = 395 + (seg % 3) * 18;

      // Overhead swing anchor over gap
      this.addAerialAnchor(x - 50, 225);
      this.addCoinArc(x - 105, roofY - 45, x + 20, roofY - 45, 4);

      this.addBuilding(x, roofY, w, style, seg % 2 === 1);

      if (seg % 3 === 0) this.addSearchlight(x + w * 0.5, roofY);
      if (seg % 3 === 1) this.addCamera(x + 28, roofY - 48);
      if (seg % 4 === 2) this.addLaser(x + w * 0.6, roofY - 42, 72, seg);
      if (seg % 5 === 3) this.addSecurityGate(x + w * 0.5, roofY - 48, seg);
      if (seg % 2 === 0) this.spawnDrone(x + w * 0.5, roofY - 110, 90, 68 + seg);

      if (seg === 8 || seg === 17) {
        this.addCheckpoint(x + w - 48, roofY);
      }
      x += w + 165;
    }

    const goalX = this.startX + TARGET_METERS * PIXELS_PER_METER;
    this.addBuilding(Math.max(x, goalX - 180), 405, 448, 'glass', false);
    this.spawnGoal(goalX, 405);
  }

  private addBuilding(x: number, roofY: number, width: number, style: 'brick' | 'glass', withNeon: boolean): void {
    const tex = style === 'brick' ? 'm06_dark_brick_tiles' : 'm06_neon_glass_tiles';
    const cols = Math.max(2, Math.round(width / 64));
    const rows = 7;
    for (let c = 0; c < cols; c++) {
      const tx = x + c * 64;
      this.visuals.push(this.scene.add.image(tx, roofY, tex, 2).setOrigin(0, 0).setDepth(6));
      for (let r = 1; r < rows; r++) {
        const f = c === 0 ? 5 : c === cols - 1 ? 6 : r % 2 === 1 ? 1 : 0;
        this.visuals.push(this.scene.add.image(tx, roofY + r * 64, tex, f).setOrigin(0, 0).setDepth(5));
      }
    }
    const h = rows * 64;
    this.bodies.push(
      this.scene.matter.add.rectangle(x + width / 2, roofY + h / 2, width, h, {
        isStatic: true,
        friction: 0,
        label: 'building',
      }),
    );
    const gid = this.nextAnchorGroupId++;
    this.anchors.push({ buildingId: gid, x: x + 28, y: roofY + 26 }, { buildingId: gid, x: x + width - 28, y: roofY + 26 });

    // Rooftop stealth cover / vent / alarm
    this.visuals.push(this.scene.add.image(x + 48, roofY, 'm06_stealth_props', gid % 2).setOrigin(0.5, 1).setDepth(7));
    if (withNeon) {
      this.visuals.push(this.scene.add.image(x + width * 0.65, roofY - 22, 'm06_neon_signs', gid % 4).setDepth(7));
    }
    if (gid % 4 === 0) {
      const alarm = this.scene.add.sprite(x + width - 30, roofY - 14, 'm06_alarm_unit', 0).setDepth(8);
      this.alarms.push(alarm);
    }
  }

  private addAerialAnchor(x: number, y: number): void {
    const ring = this.scene.add.circle(x, y, 7, 0x38f2ff, 0.35).setStrokeStyle(2, 0xffffff).setDepth(8);
    this.visuals.push(ring);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addSearchlight(x: number, roofY: number): void {
    this.visuals.push(this.scene.add.image(x, roofY - 28, 'm06_searchlight', 0).setDepth(8));
    const head = this.scene.add.image(x, roofY - 34, 'm06_searchlight', 1).setDepth(9);
    const cone = this.scene.add.triangle(0, 0, 0, 0, 0, 0, 0, 0, 0x38f2ff, 0.14).setOrigin(0, 0).setDepth(4);
    const warnIcon = this.scene.add.image(x, roofY - 64, 'm06_detection_effect', 0).setDepth(18).setVisible(false);
    this.detectors.push({
      kind: 'searchlight',
      head,
      cone,
      warnIcon,
      x,
      y: roofY - 34,
      baseAngle: -Math.PI / 2,
      amp: 0.72,
      speed: 1.4,
      phase: Math.random() * Math.PI * 2,
      range: 175,
      halfFov: 0.28,
    });
  }

  private addCamera(x: number, y: number): void {
    this.visuals.push(this.scene.add.image(x, y, 'm06_security_camera', 0).setDepth(8));
    const head = this.scene.add.image(x + 6, y, 'm06_security_camera', 1).setDepth(9);
    const cone = this.scene.add.triangle(0, 0, 0, 0, 0, 0, 0, 0, 0x38f2ff, 0.14).setOrigin(0, 0).setDepth(4);
    const warnIcon = this.scene.add.image(x, y - 30, 'm06_detection_effect', 0).setDepth(18).setVisible(false);
    this.detectors.push({
      kind: 'camera',
      head,
      cone,
      warnIcon,
      x: x + 6,
      y,
      baseAngle: Math.PI / 4,
      amp: 0.6,
      speed: 1.7,
      phase: Math.random() * Math.PI * 2,
      range: 155,
      halfFov: 0.25,
    });
  }

  private addLaser(x: number, y: number, height: number, phase: number): void {
    this.visuals.push(this.scene.add.image(x, y - height / 2 - 10, 'm06_laser_emitter').setDepth(8));
    const beam = this.scene.add.rectangle(x, y, 5, height, 0xff384c, 0.85).setDepth(13);
    this.lasers.push({ beam, x, y, height, phase, active: true });
  }

  private addSecurityGate(x: number, y: number, phase: number): void {
    const sprite = this.scene.add.image(x, y, 'm06_security_gate', 0).setDepth(10);
    const body = this.scene.matter.add.rectangle(x, y, 16, 92, { isStatic: true, friction: 0, label: 'wall' });
    this.gates.push({ sprite, body, x, y, phase, open: false });
  }

  private spawnDrone(x: number, y: number, spanX: number, speed: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm06_patrol_drone', 0).setDepth(16);
    sprite.play('m06_drone_fly');
    this.drones.push({
      sprite,
      originX: x,
      originY: y,
      spanX,
      speed,
      dir: -1,
      phase: Math.random() * Math.PI * 2,
      destroyed: false,
    });
  }

  private addCoinArc(x1: number, y1: number, x2: number, y2: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = x1 + (x2 - x1) * t;
      const arc = Math.sin(t * Math.PI) * 54;
      const y = y1 + (y2 - y1) * t - arc;
      const sprite = this.scene.add.sprite(x, y, 'collectibles', 0).setScale(0.7).setDepth(12);
      sprite.play('coin_spin');
      this.collectibles.push({ id: this.nextCollectId++, kind: 'coin', sprite, collected: false });
    }
  }

  private addCheckpoint(x: number, roofY: number): void {
    const sprite = this.scene.add.image(x, roofY, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0x38f2ff);
    this.checkpoints.push({ x, y: roofY, sprite, activated: false });
  }

  private spawnGoal(x: number, roofY: number): void {
    const cont = this.scene.add.container(x, roofY).setDepth(14);
    const pole = this.scene.add.rectangle(0, -48, 6, 96, 0x38f2ff);
    const banner = this.scene.add.rectangle(18, -82, 34, 22, 0x34d068).setStrokeStyle(2, 0xffffff);
    const label = this.scene.add.bitmapText(0, -108, 'font', 'GOAL').setOrigin(0.5).setTint(0xffd02c);
    cont.add([pole, banner, label]);
    this.goalMarker = { x, y: roofY, visual: cont };
  }
}
