import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface SkylineDrone {
  sprite: Phaser.GameObjects.Sprite;
  originX: number;
  originY: number;
  spanX: number;
  speed: number;
  dir: 1 | -1;
  phase: number;
  attackCooldownMs: number;
  attacking: boolean;
  destroyed: boolean;
}

interface DroneProjectile {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  lifeMs: number;
  active: boolean;
}

interface WindZone {
  minX: number;
  maxX: number;
  forceX: number;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 650;

/**
 * Mission 03: SKYLINE CHASE (650m)
 * High-altitude futuristic city above the clouds:
 * - Section 1 (0-210m): Glass & silver towers, helipads, narrow ledges & glass bridges
 * - Section 2 (210-440m): Flying drones with telegraphed attacks + horizontal wind zones
 * - Section 3 (440-650m): Long consecutive aerial swings with visible anchor indicators
 */
export class Mission03Skyline {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly cloudFar: Phaser.GameObjects.TileSprite;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly bgNear: Phaser.GameObjects.TileSprite;
  private readonly cloudNear: Phaser.GameObjects.TileSprite;

  private readonly anchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];
  private readonly drones: SkylineDrone[] = [];
  private readonly projectilePool: DroneProjectile[] = [];
  private readonly windZones: WindZone[] = [];

  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm03_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-42);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    const cloudH = Math.round(h * 0.65);
    this.cloudFar = scene.add
      .tileSprite(0, h - cloudH, w, cloudH, 'm03_cloud_far')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-36)
      .setAlpha(0.9);
    this.cloudFar.tileScaleX = 0.7;
    this.cloudFar.tileScaleY = cloudH / 512;

    const farH = Math.round(h * 0.68);
    const midH = Math.round(h * 0.64);
    const nearH = Math.round(h * 0.6);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm03_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm03_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm03_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

    // Decorative foreground cloud layer (zero collision bodies)
    const nearCloudH = Math.round(h * 0.34);
    this.cloudNear = scene.add
      .tileSprite(0, h - nearCloudH + 30, w, nearCloudH, 'm03_cloud_near')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(26)
      .setAlpha(0.55);
    this.cloudNear.tileScaleX = 0.75;
    this.cloudNear.tileScaleY = nearCloudH / 256;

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
    const cloudH = Math.round(h * 0.65);
    const farH = Math.round(h * 0.68);
    const midH = Math.round(h * 0.64);
    const nearH = Math.round(h * 0.6);
    const nearCloudH = Math.round(h * 0.34);
    this.cloudFar.setPosition(0, h - cloudH).setSize(w, cloudH);
    this.cloudFar.tileScaleY = cloudH / 512;
    this.bgFar.setPosition(0, h - farH).setSize(w, farH);
    this.bgFar.tileScaleY = farH / 512;
    this.bgMid.setPosition(0, h - midH).setSize(w, midH);
    this.bgMid.tileScaleY = midH / 512;
    this.bgNear.setPosition(0, h - nearH).setSize(w, nearH);
    this.bgNear.tileScaleY = nearH / 512;
    this.cloudNear.setPosition(0, h - nearCloudH + 30).setSize(w, nearCloudH);
    this.cloudNear.tileScaleY = nearCloudH / 256;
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
    isSwinging: boolean,
    onDroneStomp: (x: number, y: number) => void,
    onHeroHit: (died: boolean) => void,
  ): void {
    const dt = dtMs / 1000;
    this.cloudFar.tilePositionX = camScrollX * 0.08 + timeSec * 8;
    this.bgFar.tilePositionX = camScrollX * 0.16;
    this.bgMid.tilePositionX = camScrollX * 0.34;
    this.bgNear.tilePositionX = camScrollX * 0.56;
    this.cloudNear.tilePositionX = camScrollX * 0.78 + timeSec * 16;

    // Horizontal wind zones
    if (!hero.isDead()) {
      for (const wz of this.windZones) {
        if (hero.sprite.x >= wz.minX && hero.sprite.x <= wz.maxX) {
          const MatterBody = (Phaser.Physics.Matter as unknown as {
            Matter: { Body: { applyForce: (b: MatterJS.BodyType, pos: { x: number; y: number }, f: { x: number; y: number }) => void } };
          }).Matter.Body;
          MatterBody.applyForce(hero.body, hero.body.position, { x: wz.forceX, y: 0 });
          break;
        }
      }
    }

    // Dynamic camera zoom-out during fast / aerial web swings
    const cam = this.scene.cameras.main;
    const speed = Math.hypot(hero.body.velocity.x, hero.body.velocity.y);
    const targetZoom = isSwinging || speed > 6.5 ? 0.86 : 1.0;
    cam.setZoom(Phaser.Math.Linear(cam.zoom, targetZoom, 0.055));

    // Update drones & telegraphed attacks
    for (const d of this.drones) {
      if (d.destroyed) continue;
      d.sprite.x += d.dir * d.speed * dt;
      if (d.sprite.x <= d.originX - d.spanX) {
        d.sprite.x = d.originX - d.spanX;
        d.dir = 1;
      } else if (d.sprite.x >= d.originX + d.spanX) {
        d.sprite.x = d.originX + d.spanX;
        d.dir = -1;
      }
      d.sprite.y = d.originY + Math.sin(timeSec * 3.1 + d.phase) * 14;
      d.sprite.setFlipX(hero.sprite.x > d.sprite.x);

      const distToHero = Phaser.Math.Distance.Between(hero.sprite.x, hero.sprite.y, d.sprite.x, d.sprite.y);
      if (!d.attacking && distToHero < 280) {
        d.attackCooldownMs -= dtMs;
        if (d.attackCooldownMs <= 0) {
          d.attacking = true;
          d.attackCooldownMs = 2400;
          d.sprite.play('m03_drone_attack_anim');
          d.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            if (d.destroyed || !d.sprite.scene) return;
            d.attacking = false;
            d.sprite.play('m03_drone_idle_anim');
            this.fireProjectile(d.sprite.x, d.sprite.y, hero.sprite.x, hero.sprite.y);
          });
        }
      }

      if (!hero.isDead() && distToHero <= 22) {
        if (hero.body.velocity.y > 1.2 && hero.sprite.y < d.sprite.y - 2) {
          d.destroyed = true;
          d.sprite.destroy();
          hero.sprite.setVelocityY(-7.4);
          onDroneStomp(d.sprite.x, d.sprite.y);
        } else {
          const died = hero.takeDamage(34, hero.sprite.x < d.sprite.x ? -4.2 : 4.2);
          onHeroHit(died);
        }
      }
    }

    // Update pooled projectiles
    for (const p of this.projectilePool) {
      if (!p.active) continue;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.lifeMs -= dtMs;
      if (p.lifeMs <= 0) {
        p.active = false;
        p.sprite.setVisible(false);
        continue;
      }
      if (!hero.isDead() && Phaser.Math.Distance.Between(hero.sprite.x, hero.sprite.y, p.sprite.x, p.sprite.y) <= 18) {
        p.active = false;
        p.sprite.setVisible(false);
        const died = hero.takeDamage(25, p.vx >= 0 ? 3.5 : -3.5);
        onHeroHit(died);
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
        onCheckpoint(cp.x, cp.y);
      }
    }
    if (this.goalMarker && heroX >= this.goalMarker.x - 24 && Math.abs(heroY - this.goalMarker.y) < 170) {
      onGoal();
    }
  }

  destroy(): void {
    this.sky.destroy();
    this.cloudFar.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.bgNear.destroy();
    this.cloudNear.destroy();
    for (const v of this.visuals) v.destroy();
    for (const c of this.collectibles) c.sprite.destroy();
    for (const cp of this.checkpoints) cp.sprite.destroy();
    for (const d of this.drones) {
      if (!d.destroyed) d.sprite.destroy();
    }
    for (const p of this.projectilePool) p.sprite.destroy();
    const world = this.scene.matter?.world as (Phaser.Physics.Matter.World & { localWorld?: unknown }) | undefined;
    if (world && world.localWorld) {
      for (const b of this.bodies) world.remove(b);
    }
    this.goalMarker?.visual.destroy();
  }

  private fireProjectile(x: number, y: number, targetX: number, targetY: number): void {
    const angle = Math.atan2(targetY - y, targetX - x);
    const speed = 190;
    let proj = this.projectilePool.find((p) => !p.active);
    if (!proj) {
      const sprite = this.scene.add.image(x, y, 'm03_drone_projectile').setDepth(20);
      proj = { sprite, vx: 0, vy: 0, lifeMs: 0, active: false };
      this.projectilePool.push(proj);
    }
    proj.sprite.setPosition(x, y).setVisible(true);
    proj.vx = Math.cos(angle) * speed;
    proj.vy = Math.sin(angle) * speed;
    proj.lifeMs = 2200;
    proj.active = true;
  }

  private buildCourse(): void {
    // SECTION 1 (0-210m, x=0..5160): High-altitude tower swings, helipads & glass bridges
    this.addTower(20, 430, 320, 'glass', true);
    this.addCoinArc(370, 385, 560, 370, 5);
    this.addAerialAnchor(465, 240, true);
    this.addPlatform(600, 415, 1, 128);

    this.addCoinArc(760, 365, 960, 365, 5);
    this.addAerialAnchor(860, 230, true);
    this.addTower(990, 400, 256, 'silver', false);
    this.addHelipad(1340, 420);

    this.addCoinArc(1610, 370, 1850, 355, 5);
    this.addAerialAnchor(1730, 225, true);
    this.addTower(1880, 390, 256, 'glass', true);
    this.addPlatform(2220, 425, 0, 128);
    this.addAerialAnchor(2430, 235, true);
    this.addTower(2580, 405, 320, 'silver', false);

    this.addCoinArc(2940, 350, 3220, 350, 6);
    this.addAerialAnchor(3080, 215, true);
    this.addPlatform(3260, 415, 1, 128);
    this.addTower(3520, 395, 256, 'glass', true);
    this.addCoinArc(3820, 345, 4100, 355, 5);
    this.addAerialAnchor(3960, 220, true);
    this.addTower(4160, 410, 320, 'silver', false);
    this.addHelipad(4620, 420);
    this.addTower(4940, 405, 256, 'glass', false);
    this.addCheckpoint(5080, 405);

    // SECTION 2 (210-440m, x=5160..10680): Drone pursuit & horizontal wind zones
    this.addWindZone(5320, 6900, 0.00028);
    this.addCoinArc(5260, 355, 5580, 345, 6);
    this.addAerialAnchor(5420, 220, true);
    this.spawnDrone(5540, 300, 95, 68);
    this.addPlatform(5660, 420, 2, 128);

    this.addAerialAnchor(5920, 220, true);
    this.addTower(6080, 395, 256, 'silver', true);
    this.spawnDrone(6240, 285, 100, 74);

    this.addCoinArc(6380, 345, 6720, 345, 6);
    this.addAerialAnchor(6550, 215, true);
    this.addHelipad(6820, 415);

    this.addWindZone(7200, 9100, -0.00022);
    this.addAerialAnchor(7240, 230, true);
    this.spawnDrone(7380, 295, 110, 76);
    this.addTower(7520, 395, 256, 'glass', false);

    this.addCoinArc(7840, 345, 8180, 345, 6);
    this.addAerialAnchor(8010, 215, true);
    this.addPlatform(8240, 420, 1, 128);
    this.spawnDrone(8480, 290, 110, 80);
    this.addAerialAnchor(8560, 220, true);
    this.addTower(8740, 400, 320, 'silver', true);

    this.addCoinArc(9120, 350, 9480, 345, 6);
    this.addAerialAnchor(9300, 215, true);
    this.addPlatform(9540, 415, 0, 128);
    this.spawnDrone(9820, 290, 110, 82);
    this.addAerialAnchor(9900, 225, true);
    this.addTower(10100, 405, 320, 'glass', false);
    this.addCheckpoint(10360, 405);

    // SECTION 3 (440-650m, x=10680..15720): Long consecutive aerial swings
    this.addCoinArc(10500, 340, 10880, 330, 7);
    this.addAerialAnchor(10690, 210, true);
    this.addAerialAnchor(11050, 210, true);
    this.addPlatform(11240, 425, 3, 128);

    this.addCoinArc(11420, 345, 11840, 335, 7);
    this.addAerialAnchor(11630, 210, true);
    this.spawnDrone(11880, 285, 100, 84);
    this.addAerialAnchor(12040, 210, true);
    this.addTower(12240, 405, 256, 'silver', true);

    this.addCoinArc(12560, 345, 13000, 335, 7);
    this.addAerialAnchor(12760, 210, true);
    this.addAerialAnchor(13160, 210, true);
    this.addHelipad(13380, 420);

    this.addCoinArc(13720, 340, 14200, 335, 8);
    this.addAerialAnchor(13940, 210, true);
    this.spawnDrone(14180, 285, 110, 88);
    this.addAerialAnchor(14360, 210, true);
    this.addPlatform(14560, 415, 1, 128);

    this.addAerialAnchor(14860, 215, true);
    this.addCoinArc(14940, 345, 15280, 345, 6);
    this.addAerialAnchor(15180, 220, true);

    const goalX = this.startX + TARGET_METERS * PIXELS_PER_METER;
    this.addTower(15380, 405, 448, 'glass', false);
    this.spawnGoal(goalX, 405);
  }

  private addTower(x: number, roofY: number, width: number, style: 'glass' | 'silver', withAntenna: boolean): void {
    const tex = style === 'glass' ? 'm03_glass_buildings' : 'm03_silver_buildings';
    const cols = Math.max(2, Math.round(width / 64));
    const rows = 8;

    for (let c = 0; c < cols; c++) {
      const tx = x + c * 64;
      const capFrame = style === 'glass' ? (c === 0 ? 5 : c === cols - 1 ? 6 : 2) : c === 0 ? 7 : 2;
      const cap = this.scene.add.image(tx, roofY, tex, capFrame).setOrigin(0, 0).setDepth(6);
      this.visuals.push(cap);

      for (let r = 1; r < rows; r++) {
        const ty = roofY + r * 64;
        const frame = c === 0 ? 3 : c === cols - 1 ? 4 : r % 3 === 0 ? 7 : r % 2 === 1 ? 1 : 0;
        const tile = this.scene.add.image(tx, ty, tex, frame).setOrigin(0, 0).setDepth(5);
        this.visuals.push(tile);
      }
    }

    const totalH = rows * 64;
    const body = this.scene.matter.add.rectangle(x + width / 2, roofY + totalH / 2, width, totalH, {
      isStatic: true,
      friction: 0,
      restitution: 0,
      label: 'building',
    });
    this.bodies.push(body);

    const groupId = this.nextAnchorGroupId++;
    this.anchors.push(
      { buildingId: groupId, x: x + 28, y: roofY + 28 },
      { buildingId: groupId, x: x + width - 28, y: roofY + 28 },
    );

    if (withAntenna) {
      const ax = x + width * 0.5;
      const ant = this.scene.add.image(ax, roofY, 'm03_antenna_pack', groupId % 3).setOrigin(0.5, 1).setDepth(7);
      this.visuals.push(ant);
      this.anchors.push({ buildingId: groupId, x: ax, y: roofY - 84 });
    }
  }

  private addHelipad(x: number, y: number): void {
    const pad = this.scene.add.image(x + 128, y + 12, 'm03_helipad').setDepth(7);
    this.visuals.push(pad);
    const body = this.scene.matter.add.rectangle(x + 128, y + 4, 240, 14, {
      isStatic: true,
      friction: 0,
      label: 'platform',
    });
    this.bodies.push(body);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x: x + 128, y: y - 140 });
  }

  private addPlatform(x: number, y: number, frame: number, width: number): void {
    const cols = Math.max(1, Math.round(width / 64));
    for (let i = 0; i < cols; i++) {
      const seg = this.scene.add.image(x + 32 + i * 64, y, 'm03_rooftop_platforms', frame).setDepth(7);
      this.visuals.push(seg);
    }
    const body = this.scene.matter.add.rectangle(x + (cols * 64) / 2, y - 2, cols * 64, 12, {
      isStatic: true,
      friction: 0,
      label: 'platform',
    });
    this.bodies.push(body);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x: x + (cols * 64) / 2, y: y - 120 });
  }

  private addAerialAnchor(x: number, y: number, withPylon: boolean): void {
    if (withPylon) {
      const pylon = this.scene.add.image(x, y + 48, 'm03_antenna_pack', 3).setDepth(4);
      this.visuals.push(pylon);
    }
    const ring = this.scene.add.circle(x, y, 7, 0x4ef6ff, 0.35).setStrokeStyle(2, 0xd4ffff).setDepth(8);
    const core = this.scene.add.circle(x, y, 3, 0xffffff, 0.95).setDepth(9);
    this.visuals.push(ring, core);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addWindZone(minX: number, maxX: number, forceX: number): void {
    this.windZones.push({ minX, maxX, forceX });
    for (let wx = minX + 90; wx < maxX - 80; wx += 260) {
      const streak = this.scene.add.sprite(wx, 290 + ((wx / 260) % 2) * 55, 'm03_wind_effect', 0).setDepth(18).setAlpha(0.72);
      streak.setFlipX(forceX < 0);
      streak.play('m03_wind_streak');
      this.visuals.push(streak);
    }
  }

  private spawnDrone(x: number, y: number, spanX: number, speed: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm03_drone_idle', 0).setDepth(16);
    sprite.play('m03_drone_idle_anim');
    this.drones.push({
      sprite,
      originX: x,
      originY: y,
      spanX,
      speed,
      dir: -1,
      phase: Math.random() * Math.PI * 2,
      attackCooldownMs: 900,
      attacking: false,
      destroyed: false,
    });
  }

  private addCoinArc(x1: number, y1: number, x2: number, y2: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = x1 + (x2 - x1) * t;
      const arc = Math.sin(t * Math.PI) * 56;
      const y = y1 + (y2 - y1) * t - arc;
      const sprite = this.scene.add.sprite(x, y, 'collectibles', 0).setScale(0.7).setDepth(12);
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
    const sprite = this.scene.add.image(x, roofY, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0x4ef6ff);
    this.checkpoints.push({ x, y: roofY, sprite, activated: false });
  }

  private spawnGoal(x: number, roofY: number): void {
    const cont = this.scene.add.container(x, roofY).setDepth(14);
    const pole = this.scene.add.rectangle(0, -48, 6, 96, 0x4ef6ff);
    const banner = this.scene.add.rectangle(18, -82, 34, 22, 0x34d068).setStrokeStyle(2, 0xffffff);
    const label = this.scene.add.bitmapText(0, -108, 'font', 'GOAL').setOrigin(0.5).setTint(0xffd02c);
    cont.add([pole, banner, label]);
    this.goalMarker = { x, y: roofY, visual: cont };
  }
}
