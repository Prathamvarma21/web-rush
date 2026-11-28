import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface MovingVehicle {
  sprite: Phaser.GameObjects.Image;
  body: MatterJS.BodyType;
  roofY: number;
  halfW: number;
  speed: number;
  dir: 1 | -1;
  minX: number;
  maxX: number;
  prevX: number;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 450;
const STREET_Y = 660;

/**
 * Mission 02: DOWNTOWN ESCAPE (450m)
 * - Section A (0-150m): Commercial rooftop escape (billboards, fire escapes, wider gaps)
 * - Section B (150-310m): Street-level traffic (moving taxis, buses & flat-roof trucks)
 * - Section C (310-450m): Downtown pursuit (rooftop patrol bots & consecutive swings)
 */
export class Mission02Downtown {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly bgNear: Phaser.GameObjects.TileSprite;

  private readonly anchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];
  private readonly vehicles: MovingVehicle[] = [];
  private readonly patrolBots: Array<{
    sprite: Phaser.GameObjects.Sprite;
    minX: number;
    maxX: number;
    speed: number;
    dir: 1 | -1;
    destroyed: boolean;
  }> = [];

  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm02_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-40);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.62);
    const nearH = Math.round(h * 0.58);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm02_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm02_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm02_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

    this.buildCourse();
  }

  getStartingHeroPos(): { x: number; y: number } {
    return { x: this.startX, y: 400 };
  }

  getAnchors(): readonly WebAnchor[] {
    return this.anchors;
  }

  ensureGeneratedUntil(_targetX: number): void {
    // Entire deterministic 450m course is constructed upfront with modest body count.
  }

  pruneBehind(_minX: number): void {
    // Keep course intact so checkpoint respawns remain safe.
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
  }

  update(
    dtMs: number,
    camScrollX: number,
    hero: {
      sprite: Phaser.Physics.Matter.Sprite;
      body: MatterJS.BodyType;
      isGrounded: () => boolean;
      isDead: () => boolean;
      takeDamage: (amt: number, knockX: number) => boolean;
    },
    onBotStomp: (x: number, y: number) => void,
    onHeroHit: (died: boolean) => void,
  ): void {
    const dt = dtMs / 1000;
    this.bgFar.tilePositionX = camScrollX * 0.14;
    this.bgMid.tilePositionX = camScrollX * 0.34;
    this.bgNear.tilePositionX = camScrollX * 0.56;

    const MatterBody = (Phaser.Physics.Matter as unknown as {
      Matter: { Body: { setPosition: (b: MatterJS.BodyType, pos: { x: number; y: number }) => void; setVelocity: (b: MatterJS.BodyType, v: { x: number; y: number }) => void } };
    }).Matter.Body;

    // Move street vehicles and carry hero horizontally when standing on vehicle roof
    for (const v of this.vehicles) {
      v.prevX = v.sprite.x;
      let nx = v.sprite.x + v.dir * v.speed * dt;
      if (nx <= v.minX) {
        nx = v.minX;
        v.dir = 1;
        v.sprite.setFlipX(false);
      } else if (nx >= v.maxX) {
        nx = v.maxX;
        v.dir = -1;
        v.sprite.setFlipX(true);
      }
      v.sprite.x = nx;
      MatterBody.setPosition(v.body, { x: nx, y: v.body.position.y });
      const dx = nx - v.prevX;

      if (
        !hero.isDead() &&
        hero.isGrounded() &&
        Math.abs(hero.sprite.x - nx) <= v.halfW + 6 &&
        Math.abs(hero.sprite.y + 16 - v.roofY) <= 14
      ) {
        MatterBody.setPosition(hero.body, { x: hero.body.position.x + dx, y: hero.body.position.y });
      }
    }

    // Update Mission 02 rooftop patrol bots
    for (const bot of this.patrolBots) {
      if (bot.destroyed) continue;
      bot.sprite.x += bot.dir * bot.speed * dt;
      if (bot.sprite.x <= bot.minX) {
        bot.sprite.x = bot.minX;
        bot.dir = 1;
      } else if (bot.sprite.x >= bot.maxX) {
        bot.sprite.x = bot.maxX;
        bot.dir = -1;
      }
      bot.sprite.setFlipX(bot.dir > 0);

      if (hero.isDead()) continue;
      const dist = Phaser.Math.Distance.Between(hero.sprite.x, hero.sprite.y, bot.sprite.x, bot.sprite.y - 16);
      if (dist <= 22) {
        const heroVy = hero.body.velocity.y;
        const botCenterY = bot.sprite.y - 16;
        if (heroVy > 1.2 && hero.sprite.y < botCenterY - 2) {
          bot.destroyed = true;
          bot.sprite.destroy();
          hero.sprite.setVelocityY(-7.2);
          onBotStomp(bot.sprite.x, botCenterY);
        } else {
          const knockDir = hero.sprite.x < bot.sprite.x ? -4.2 : 4.2;
          const died = hero.takeDamage(34, knockDir);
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
        onCheckpoint(cp.x, cp.y);
      }
    }
    if (this.goalMarker && heroX >= this.goalMarker.x - 24 && Math.abs(heroY - this.goalMarker.y) < 160) {
      onGoal();
    }
  }

  destroy(): void {
    this.sky.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.bgNear.destroy();
    for (const v of this.visuals) v.destroy();
    for (const c of this.collectibles) c.sprite.destroy();
    for (const cp of this.checkpoints) cp.sprite.destroy();
    const world = this.scene.matter?.world as (Phaser.Physics.Matter.World & { localWorld?: unknown }) | undefined;
    const canRemove = Boolean(world && world.localWorld);
    for (const veh of this.vehicles) {
      veh.sprite.destroy();
      if (canRemove) world!.remove(veh.body);
    }
    for (const bot of this.patrolBots) {
      if (!bot.destroyed) bot.sprite.destroy();
    }
    if (canRemove) {
      for (const b of this.bodies) world!.remove(b);
    }
    this.goalMarker?.visual.destroy();
  }

  private buildCourse(): void {
    // SECTION A (0-150m, x=0..3720): Commercial Rooftop Escape
    this.addBuilding(20, 440, 320, 'commercial', true, true);
    this.addCoinArc(360, 405, 500, 405, 4);
    this.addBuilding(510, 420, 256, 'apartment', false, false);
    this.addFireEscapeBridge(766, 420);

    this.addBuilding(940, 390, 320, 'commercial', true, false);
    this.addCoinArc(1280, 355, 1460, 355, 4);
    this.addBillboardAnchor(1370, 260);
    this.addBuilding(1480, 430, 256, 'apartment', false, true);

    this.addCoinArc(1760, 385, 1950, 370, 5);
    this.addBillboardAnchor(1855, 250);
    this.addBuilding(1980, 400, 320, 'commercial', true, false);
    this.addFireEscapeBridge(2300, 430);

    this.addBuilding(2480, 415, 256, 'apartment', false, true);
    this.addCoinArc(2760, 375, 2970, 375, 5);
    this.addBillboardAnchor(2865, 260);
    this.addBuilding(3000, 440, 320, 'commercial', true, false);

    // Descent step-down platform & Checkpoint 1 at ~150m (x=3720)
    this.addFireEscapeBridge(3340, 520);
    this.addBuilding(3520, 540, 256, 'apartment', false, false);
    this.addCheckpoint(3650, 540);

    // SECTION B (150-310m, x=3776..7560): Street-Level Traffic
    this.buildStreetSection(3776, 7560);
    this.addCheckpoint(7480, STREET_Y);

    // SECTION C (310-450m, x=7560..10920): Downtown Pursuit
    this.addFireEscapeBridge(7580, 580);
    this.addFireEscapeBridge(7760, 500);
    this.addBuilding(7940, 435, 320, 'commercial', true, false);
    this.spawnPatrolBot(8100, 435, 7970, 8230, 62);

    this.addCoinArc(8280, 385, 8490, 375, 5);
    this.addBillboardAnchor(8385, 255);
    this.addBuilding(8520, 410, 256, 'apartment', false, true);
    this.spawnPatrolBot(8640, 410, 8550, 8745, 68);

    this.addCoinArc(8800, 365, 9020, 365, 5);
    this.addBillboardAnchor(8910, 240);
    this.addBuilding(9060, 395, 320, 'commercial', true, false);
    this.spawnPatrolBot(9220, 395, 9090, 9350, 72);

    this.addCoinArc(9400, 355, 9630, 365, 5);
    this.addBillboardAnchor(9515, 240);
    this.addBuilding(9660, 420, 256, 'apartment', false, false);
    this.addFireEscapeBridge(9916, 415);

    this.addBuilding(10090, 395, 320, 'commercial', true, false);
    this.spawnPatrolBot(10240, 395, 10120, 10380, 76);

    this.addCoinArc(10430, 355, 10630, 355, 5);
    this.addBuilding(10650, 410, 384, 'commercial', false, false);
    const goalX = this.startX + TARGET_METERS * PIXELS_PER_METER;
    this.spawnGoal(goalX, 410);
  }

  private addBuilding(
    x: number,
    roofY: number,
    width: number,
    style: 'commercial' | 'apartment',
    withBillboard: boolean,
    withFireEscapeRight: boolean,
  ): void {
    const tex = style === 'commercial' ? 'm02_commercial_buildings' : 'm02_apartment_buildings';
    const cols = Math.max(2, Math.round(width / 64));
    const rows = 7;

    for (let c = 0; c < cols; c++) {
      const tx = x + c * 64;
      // Rooftop cap (frame 3 or 7)
      const capFrame = c === 0 && style === 'commercial' ? 7 : 3;
      const cap = this.scene.add.image(tx, roofY, tex, capFrame).setOrigin(0, 0).setDepth(6);
      this.visuals.push(cap);

      for (let r = 1; r < rows; r++) {
        const ty = roofY + r * 64;
        const frame =
          c === 0
            ? 5
            : c === cols - 1
              ? 6
              : r === rows - 1 && style === 'commercial'
                ? 2
                : r % 2 === 1
                  ? 1
                  : 0;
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

    // Web anchor points along upper facade
    const groupId = this.nextAnchorGroupId++;
    this.anchors.push(
      { buildingId: groupId, x: x + 28, y: roofY + 26 },
      { buildingId: groupId, x: x + width - 28, y: roofY + 26 },
    );

    if (withBillboard) {
      const bx = x + width * 0.5;
      const bb = this.scene.add.image(bx, roofY, 'm02_billboard').setOrigin(0.5, 1).setDepth(7);
      this.visuals.push(bb);
      this.anchors.push({ buildingId: groupId, x: bx, y: roofY - 76 });
    } else {
      const vent = this.scene.add.image(x + width * 0.35, roofY, 'm02_street_props', 5).setOrigin(0.5, 1).setDepth(7);
      this.visuals.push(vent);
    }

    if (withFireEscapeRight) {
      const fe = this.scene.add.image(x + width + 24, roofY + 56, 'm02_fire_escape', 1).setOrigin(0.5, 0.5).setDepth(7);
      this.visuals.push(fe);
      const feBody = this.scene.matter.add.rectangle(x + width + 24, roofY + 68, 56, 12, {
        isStatic: true,
        friction: 0,
        label: 'platform',
      });
      this.bodies.push(feBody);
    }
  }

  private addFireEscapeBridge(x: number, y: number): void {
    const seg1 = this.scene.add.image(x + 32, y - 10, 'm02_fire_escape', 0).setDepth(7);
    const seg2 = this.scene.add.image(x + 96, y - 10, 'm02_fire_escape', 2).setDepth(7);
    this.visuals.push(seg1, seg2);
    const body = this.scene.matter.add.rectangle(x + 64, y + 6, 124, 12, {
      isStatic: true,
      friction: 0,
      label: 'platform',
    });
    this.bodies.push(body);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x: x + 64, y: y - 95 });
  }

  private addBillboardAnchor(x: number, y: number): void {
    const bb = this.scene.add.image(x, y + 48, 'm02_billboard').setOrigin(0.5, 1).setDepth(4);
    this.visuals.push(bb);
    const marker = this.scene.add.circle(x, y, 5, 0xffe67a, 0.9).setDepth(8);
    this.visuals.push(marker);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private buildStreetSection(startX: number, endX: number): void {
    const len = endX - startX;
    // Continuous road tiles at STREET_Y
    for (let tx = startX; tx < endX; tx += 32) {
      const frame = ((tx / 32) | 0) % 7 === 0 ? 2 : 0;
      const road = this.scene.add.image(tx, STREET_Y, 'm02_street_tiles', frame).setOrigin(0, 0).setDepth(5);
      const under = this.scene.add.rectangle(tx + 16, STREET_Y + 80, 32, 128, 0x1b1d26).setDepth(4);
      this.visuals.push(road, under);
    }

    const roadBody = this.scene.matter.add.rectangle(startX + len / 2, STREET_Y + 32, len, 64, {
      isStatic: true,
      friction: 0,
      restitution: 0,
      label: 'building',
    });
    this.bodies.push(roadBody);

    // Street lamps (overhead swing anchors) & street props
    for (let px = startX + 180; px < endX - 160; px += 260) {
      const lamp = this.scene.add.image(px, STREET_Y, 'm02_street_props', 1).setOrigin(0.5, 1).setDepth(6);
      const bin = this.scene.add.image(px + 65, STREET_Y, 'm02_street_props', (px / 260) % 2 === 0 ? 2 : 4).setOrigin(0.5, 1).setDepth(6);
      this.visuals.push(lamp, bin);
      this.anchors.push({ buildingId: this.nextAnchorGroupId++, x: px, y: STREET_Y - 190 });
    }

    // Moving vehicles with flat upper platform bodies
    this.spawnVehicle('m02_taxi', startX + 340, startX + 180, startX + 980, 88, 1, 128, 64, 14);
    this.spawnVehicle('m02_bus', startX + 1250, startX + 980, startX + 1900, 68, -1, 224, 80, 8);
    this.spawnVehicle('m02_truck', startX + 2150, startX + 1880, startX + 2750, 74, 1, 176, 80, 10);
    this.spawnVehicle('m02_taxi', startX + 2950, startX + 2720, endX - 180, 96, -1, 128, 64, 14);

    // Aerial coins above vehicles
    for (let cx = startX + 340; cx < endX - 240; cx += 480) {
      this.addCoinArc(cx, STREET_Y - 110, cx + 220, STREET_Y - 110, 4);
    }
  }

  private spawnVehicle(
    texKey: string,
    x: number,
    minX: number,
    maxX: number,
    speed: number,
    dir: 1 | -1,
    w: number,
    h: number,
    roofInsetTop: number,
  ): void {
    const sprite = this.scene.add.image(x, STREET_Y, texKey).setOrigin(0.5, 1).setDepth(12);
    sprite.setFlipX(dir < 0);
    const roofY = STREET_Y - h + roofInsetTop;
    const platW = w - 24;
    const platH = 14;
    const body = this.scene.matter.add.rectangle(x, roofY + platH / 2, platW, platH, {
      isStatic: true,
      friction: 0,
      restitution: 0,
      label: 'platform',
    });

    this.vehicles.push({
      sprite,
      body,
      roofY,
      halfW: platW / 2,
      speed,
      dir,
      minX,
      maxX,
      prevX: x,
    });
  }

  private spawnPatrolBot(x: number, roofY: number, minX: number, maxX: number, speed: number): void {
    const sprite = this.scene.add.sprite(x, roofY, 'm02_rooftop_enemy', 0).setOrigin(0.5, 60 / 64).setDepth(15);
    sprite.play('m02_rooftop_enemy_walk');
    this.patrolBots.push({
      sprite,
      minX,
      maxX,
      speed,
      dir: -1,
      destroyed: false,
    });
  }

  private addCoinArc(x1: number, y1: number, x2: number, y2: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = x1 + (x2 - x1) * t;
      const arc = Math.sin(t * Math.PI) * 52;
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
    const sprite = this.scene.add.image(x, roofY, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0x4ae8ff);
    this.checkpoints.push({ x, y: roofY, sprite, activated: false });
  }

  private spawnGoal(x: number, roofY: number): void {
    const cont = this.scene.add.container(x, roofY).setDepth(14);
    const pole = this.scene.add.rectangle(0, -48, 6, 96, 0xffd02c);
    const banner = this.scene.add.rectangle(18, -82, 34, 22, 0x34d068).setStrokeStyle(2, 0xffffff);
    const label = this.scene.add.bitmapText(0, -108, 'font', 'GOAL').setOrigin(0.5).setTint(0xffd02c);
    cont.add([pole, banner, label]);
    this.goalMarker = { x, y: roofY, visual: cont };
  }
}
