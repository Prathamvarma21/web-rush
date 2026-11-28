import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface MovingCraneHook {
  sprite: Phaser.GameObjects.Image;
  anchor: WebAnchor;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
}

interface MovingPlatform {
  sprite: Phaser.GameObjects.Image;
  body: MatterJS.BodyType;
  originX: number;
  originY: number;
  spanX: number;
  spanY: number;
  speed: number;
  phase: number;
  halfW: number;
  topOffset: number;
  prevX: number;
  prevY: number;
}

interface CollapsingPlatform {
  sprite: Phaser.GameObjects.Sprite;
  body: MatterJS.BodyType;
  x: number;
  y: number;
  state: 'solid' | 'cracking' | 'broken';
  timerMs: number;
}

interface SwingingSteelLoad {
  sprite: Phaser.GameObjects.Image;
  cable: Phaser.GameObjects.Line;
  pivotX: number;
  pivotY: number;
  ropeLen: number;
  amp: number;
  speed: number;
  phase: number;
}

interface FallingDebris {
  sprite: Phaser.GameObjects.Image;
  warn: Phaser.GameObjects.Rectangle;
  originX: number;
  originY: number;
  vy: number;
  state: 'idle' | 'warn' | 'falling';
  timerMs: number;
}

const PIXELS_PER_METER = 24;
const TARGET_METERS = 850;

/**
 * Mission 04: CONSTRUCTION ZONE (850m)
 * - Section 1 (0-280m): Scaffold traversal & collapsing temporary platforms
 * - Section 2 (280-580m): Crane swinging (moving crane hooks as dynamic web anchors),
 *   suspended platforms & vertical construction lifts
 * - Section 3 (580-850m): Timed escape across unfinished towers, swinging steel loads & falling debris
 */
export class Mission04Construction {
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
  private readonly craneHooks: MovingCraneHook[] = [];
  private readonly movingPlatforms: MovingPlatform[] = [];
  private readonly collapsePlatforms: CollapsingPlatform[] = [];
  private readonly steelLoads: SwingingSteelLoad[] = [];
  private readonly debrisList: FallingDebris[] = [];

  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;
  private readonly startX = 120;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm04_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-40);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    const farH = Math.round(h * 0.66);
    const midH = Math.round(h * 0.64);
    const nearH = Math.round(h * 0.6);

    this.bgFar = scene.add.tileSprite(0, h - farH, w, farH, 'm04_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.7;
    this.bgFar.tileScaleY = farH / 512;

    this.bgMid = scene.add.tileSprite(0, h - midH, w, midH, 'm04_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.7;
    this.bgMid.tileScaleY = midH / 512;

    this.bgNear = scene.add.tileSprite(0, h - nearH, w, nearH, 'm04_bg_near').setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
    this.bgNear.tileScaleX = 0.7;
    this.bgNear.tileScaleY = nearH / 512;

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
    const midH = Math.round(h * 0.64);
    const nearH = Math.round(h * 0.6);
    this.bgFar.setPosition(0, h - farH).setSize(w, farH);
    this.bgFar.tileScaleY = farH / 512;
    this.bgMid.setPosition(0, h - midH).setSize(w, midH);
    this.bgMid.tileScaleY = midH / 512;
    this.bgNear.setPosition(0, h - nearH).setSize(w, nearH);
    this.bgNear.tileScaleY = nearH / 512;
  }

  update(
    dtMs: number,
    timeSec: number,
    camScrollX: number,
    hero: {
      sprite: Phaser.Physics.Matter.Sprite;
      body: MatterJS.BodyType;
      isGrounded: () => boolean;
      isDead: () => boolean;
      takeDamage: (amt: number, knockX: number) => boolean;
    },
    onHeroHit: (died: boolean) => void,
  ): void {
    const dt = dtMs / 1000;
    this.bgFar.tilePositionX = camScrollX * 0.14;
    this.bgMid.tilePositionX = camScrollX * 0.34;
    this.bgNear.tilePositionX = camScrollX * 0.56;

    const MatterBody = (Phaser.Physics.Matter as unknown as {
      Matter: { Body: { setPosition: (b: MatterJS.BodyType, pos: { x: number; y: number }) => void } };
    }).Matter.Body;

    // 1. Dynamic moving crane hooks (live web anchors)
    for (const h of this.craneHooks) {
      let nx = h.sprite.x + h.dir * h.speed * dt;
      if (nx <= h.minX) {
        nx = h.minX;
        h.dir = 1;
      } else if (nx >= h.maxX) {
        nx = h.maxX;
        h.dir = -1;
      }
      h.sprite.x = nx;
      h.anchor.x = nx;
      h.anchor.y = h.sprite.y + 18;
    }

    // 2. Suspended platforms & vertical construction lifts
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;
      const nx = mp.originX + Math.sin(timeSec * mp.speed + mp.phase) * mp.spanX;
      const ny = mp.originY + Math.sin(timeSec * mp.speed + mp.phase) * mp.spanY;
      mp.sprite.setPosition(nx, ny);
      MatterBody.setPosition(mp.body, { x: nx, y: ny + mp.topOffset });
      const dx = nx - mp.prevX;
      const dy = ny - mp.prevY;

      if (
        !hero.isDead() &&
        hero.isGrounded() &&
        Math.abs(hero.sprite.x - nx) <= mp.halfW + 6 &&
        Math.abs(hero.sprite.y + 16 - (ny + mp.topOffset - 6)) <= 16
      ) {
        MatterBody.setPosition(hero.body, {
          x: hero.body.position.x + dx,
          y: hero.body.position.y + dy,
        });
      }
    }

    // 3. Collapsing temporary platforms (crack -> break -> respawn cleanly)
    for (const cp of this.collapsePlatforms) {
      if (cp.state === 'solid') {
        if (
          !hero.isDead() &&
          hero.isGrounded() &&
          Math.abs(hero.sprite.x - cp.x) <= 34 &&
          Math.abs(hero.sprite.y + 16 - (cp.y - 12)) <= 14
        ) {
          cp.state = 'cracking';
          cp.timerMs = 680;
          cp.sprite.play('m04_collapse_anim');
        }
      } else if (cp.state === 'cracking') {
        cp.timerMs -= dtMs;
        if (cp.timerMs <= 0) {
          cp.state = 'broken';
          cp.timerMs = 2800;
          cp.sprite.setVisible(false);
          MatterBody.setPosition(cp.body, { x: cp.x, y: 2600 });
          const dust = this.scene.add.sprite(cp.x, cp.y, 'm04_dust_effect', 0).setDepth(18);
          dust.play('m04_dust_burst');
          dust.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => dust.destroy());
        }
      } else {
        cp.timerMs -= dtMs;
        if (cp.timerMs <= 0) {
          cp.state = 'solid';
          cp.sprite.setTexture('m04_collapse_platform', 0).setVisible(true);
          MatterBody.setPosition(cp.body, { x: cp.x, y: cp.y });
        }
      }
    }

    // 4. Swinging steel loads (predictable pendulum hazard)
    for (const sl of this.steelLoads) {
      const ang = Math.sin(timeSec * sl.speed + sl.phase) * sl.amp;
      const lx = sl.pivotX + Math.sin(ang) * sl.ropeLen;
      const ly = sl.pivotY + Math.cos(ang) * sl.ropeLen;
      sl.sprite.setPosition(lx, ly);
      sl.cable.setTo(sl.pivotX, sl.pivotY, lx, ly);
      if (!hero.isDead() && Math.abs(hero.sprite.x - lx) < 48 && Math.abs(hero.sprite.y - ly) < 22) {
        const died = hero.takeDamage(34, hero.sprite.x < lx ? -4.2 : 4.2);
        onHeroHit(died);
      }
    }

    // 5. Falling debris with clear warning markers
    for (const d of this.debrisList) {
      if (d.state === 'idle') {
        if (Math.abs(hero.sprite.x - d.originX) < 170) {
          d.state = 'warn';
          d.timerMs = 650;
          d.warn.setVisible(true);
        }
      } else if (d.state === 'warn') {
        d.timerMs -= dtMs;
        d.warn.setAlpha(Math.sin(timeSec * 24) > 0 ? 0.95 : 0.35);
        if (d.timerMs <= 0) {
          d.state = 'falling';
          d.warn.setVisible(false);
          d.sprite.setPosition(d.originX, d.originY).setVisible(true);
          d.vy = 110;
        }
      } else {
        d.vy = Math.min(360, d.vy + 260 * dt);
        d.sprite.y += d.vy * dt;
        if (!hero.isDead() && Phaser.Math.Distance.Between(hero.sprite.x, hero.sprite.y, d.sprite.x, d.sprite.y) < 18) {
          d.sprite.setVisible(false);
          d.state = 'idle';
          const died = hero.takeDamage(28, -3.2);
          onHeroHit(died);
          continue;
        }
        if (d.sprite.y > 760) {
          d.sprite.setVisible(false);
          d.state = 'idle';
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
    if (this.goalMarker && heroX >= this.goalMarker.x - 24 && Math.abs(heroY - this.goalMarker.y) < 170) {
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
    for (const h of this.craneHooks) h.sprite.destroy();
    for (const sl of this.steelLoads) {
      sl.sprite.destroy();
      sl.cable.destroy();
    }
    for (const d of this.debrisList) {
      d.sprite.destroy();
      d.warn.destroy();
    }
    const world = this.scene.matter?.world as (Phaser.Physics.Matter.World & { localWorld?: unknown }) | undefined;
    const canRemove = Boolean(world && world.localWorld);
    for (const mp of this.movingPlatforms) {
      mp.sprite.destroy();
      if (canRemove) world!.remove(mp.body);
    }
    for (const cp of this.collapsePlatforms) {
      cp.sprite.destroy();
      if (canRemove) world!.remove(cp.body);
    }
    if (canRemove) {
      for (const b of this.bodies) world!.remove(b);
    }
    this.goalMarker?.visual.destroy();
  }

  private buildCourse(): void {
    // SECTION 1 (0-280m, x=0..6840): Scaffold traversal & collapsing platforms
    this.addConcreteStructure(20, 430, 320, 6);
    this.addScaffoldBridge(420, 425, 192);
    this.addCollapsingPlatform(720, 420);
    this.addCollapsingPlatform(850, 405);
    this.addSteelSkeletonTower(980, 395, 256);

    this.addCoinArc(1260, 355, 1460, 355, 4);
    this.addStaticAnchor(1360, 225);
    this.addConcreteStructure(1490, 415, 256, 6);
    this.addCollapsingPlatform(1850, 410);
    this.addScaffoldBridge(2010, 420, 256);
    this.addSteelSkeletonTower(2360, 395, 256);

    this.addCoinArc(2650, 350, 2900, 350, 5);
    this.addStaticAnchor(2775, 220);
    this.addCollapsingPlatform(2980, 415);
    this.addCollapsingPlatform(3130, 405);
    this.addConcreteStructure(3280, 410, 320, 6);

    this.addScaffoldBridge(3680, 425, 192);
    this.addSteelSkeletonTower(3980, 395, 256);
    this.addCoinArc(4280, 345, 4560, 355, 5);
    this.addStaticAnchor(4420, 220);
    this.addConcreteStructure(4640, 415, 256, 6);
    this.addCollapsingPlatform(5000, 415);
    this.addCollapsingPlatform(5160, 400);
    this.addSteelSkeletonTower(5320, 395, 320);
    this.addScaffoldBridge(5720, 420, 192);
    this.addConcreteStructure(6000, 405, 320, 6);
    this.addCheckpoint(6160, 405);

    // SECTION 2 (280-580m, x=6840..14040): Crane swinging, suspended platforms & vertical lifts
    this.addCraneWithHook(6620, 210, 6480, 6780, 75);
    this.addCoinArc(6440, 345, 6820, 345, 5);
    this.addSuspendedPlatform(6940, 420, 90, 0, 1.5);
    this.addConcreteStructure(7180, 410, 256, 6);

    this.addVerticalLift(7560, 400, 70);
    this.addCraneWithHook(7960, 200, 7820, 8100, 82);
    this.addCoinArc(7780, 340, 8160, 340, 5);
    this.addSteelSkeletonTower(8260, 400, 256);

    this.addSuspendedPlatform(8660, 415, 110, 0, 1.7);
    this.addCraneWithHook(9100, 205, 8960, 9240, 88);
    this.addVerticalLift(9440, 395, 75);
    this.addConcreteStructure(9660, 410, 256, 6);

    this.addCraneWithHook(10140, 200, 9980, 10280, 92);
    this.addCoinArc(9960, 335, 10340, 335, 6);
    this.addSuspendedPlatform(10460, 415, 100, 0, 1.8);
    this.addSteelSkeletonTower(10720, 395, 256);

    this.addCraneWithHook(11220, 205, 11060, 11360, 95);
    this.addSuspendedPlatform(11540, 420, 105, 0, 1.85);
    this.addVerticalLift(11820, 395, 70);
    this.addConcreteStructure(12040, 405, 320, 6);

    this.addCraneWithHook(12580, 200, 12420, 12720, 92);
    this.addCoinArc(12400, 335, 12780, 335, 6);
    this.addSteelSkeletonTower(12920, 400, 256);
    this.addSuspendedPlatform(13320, 415, 95, 0, 1.75);
    this.addConcreteStructure(13580, 405, 320, 6);
    this.addCheckpoint(13740, 405);

    // SECTION 3 (580-850m, x=14040..20520): Timed escape, steel loads & falling debris
    this.addSwingingLoad(14140, 215, 150, 2.0);
    this.addCollapsingPlatform(14320, 415);
    this.addFallingDebris(14480, 110);
    this.addSteelSkeletonTower(14540, 400, 256);

    this.addCraneWithHook(15020, 205, 14880, 15160, 96);
    this.addCoinArc(14860, 340, 15240, 340, 6);
    this.addConcreteStructure(15340, 410, 256, 6);
    this.addFallingDebris(15480, 110);

    this.addSwingingLoad(15800, 210, 155, 2.2);
    this.addSuspendedPlatform(16020, 420, 100, 0, 1.9);
    this.addCollapsingPlatform(16300, 410);
    this.addSteelSkeletonTower(16460, 395, 256);

    this.addCraneWithHook(16960, 200, 16820, 17100, 100);
    this.addSwingingLoad(17300, 215, 150, 2.3);
    this.addConcreteStructure(17480, 405, 256, 6);
    this.addFallingDebris(17620, 110);

    this.addCollapsingPlatform(17900, 410);
    this.addCollapsingPlatform(18080, 400);
    this.addCraneWithHook(18460, 205, 18320, 18600, 104);
    this.addCoinArc(18300, 335, 18720, 335, 6);
    this.addSteelSkeletonTower(18820, 400, 256);

    this.addSwingingLoad(19280, 210, 155, 2.4);
    this.addSuspendedPlatform(19520, 415, 100, 0, 2.0);
    this.addStaticAnchor(19820, 220);
    this.addCoinArc(19720, 345, 20020, 345, 5);

    const goalX = this.startX + TARGET_METERS * PIXELS_PER_METER;
    this.addConcreteStructure(20080, 405, 448, 6);
    this.spawnGoal(goalX, 405);
  }

  private addConcreteStructure(x: number, roofY: number, width: number, rows: number): void {
    const cols = Math.max(2, Math.round(width / 64));
    for (let c = 0; c < cols; c++) {
      const tx = x + c * 64;
      const capFrame = c === 0 ? 5 : c === cols - 1 ? 6 : 1;
      this.visuals.push(this.scene.add.image(tx, roofY, 'm04_concrete_tiles', capFrame).setOrigin(0, 0).setDepth(6));
      for (let r = 1; r < rows; r++) {
        const f = c === cols - 1 && r % 2 === 1 ? 2 : r === 2 ? 3 : r === 3 ? 7 : 0;
        this.visuals.push(this.scene.add.image(tx, roofY + r * 64, 'm04_concrete_tiles', f).setOrigin(0, 0).setDepth(5));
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
    this.visuals.push(this.scene.add.image(x + 48, roofY, 'm04_construction_props', gid % 4).setOrigin(0.5, 1).setDepth(7));
  }

  private addSteelSkeletonTower(x: number, roofY: number, width: number): void {
    const cols = Math.max(2, Math.round(width / 64));
    const rows = 6;
    for (let c = 0; c < cols; c++) {
      const tx = x + c * 64;
      this.visuals.push(this.scene.add.image(tx, roofY, 'm04_steel_tiles', c % 2 === 0 ? 7 : 4).setOrigin(0, 0).setDepth(6));
      for (let r = 1; r < rows; r++) {
        const f = c === 0 || c === cols - 1 ? 1 : r % 2 === 0 ? 2 : 0;
        this.visuals.push(this.scene.add.image(tx, roofY + r * 64, 'm04_steel_tiles', f).setOrigin(0, 0).setDepth(5));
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
  }

  private addScaffoldBridge(x: number, y: number, width: number): void {
    const cols = Math.max(2, Math.round(width / 64));
    for (let c = 0; c < cols; c++) {
      this.visuals.push(this.scene.add.image(x + c * 64, y, 'm04_scaffold_tiles', c === 1 ? 1 : 0).setOrigin(0, 0).setDepth(6));
    }
    this.bodies.push(
      this.scene.matter.add.rectangle(x + (cols * 64) / 2, y + 6, cols * 64, 12, {
        isStatic: true,
        friction: 0,
        label: 'platform',
      }),
    );
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x: x + (cols * 64) / 2, y: y - 110 });
  }

  private addStaticAnchor(x: number, y: number): void {
    const ring = this.scene.add.circle(x, y, 7, 0xffe048, 0.35).setStrokeStyle(2, 0xffffff).setDepth(8);
    this.visuals.push(ring);
    this.anchors.push({ buildingId: this.nextAnchorGroupId++, x, y });
  }

  private addCraneWithHook(cx: number, armY: number, minX: number, maxX: number, speed: number): void {
    const base = this.scene.add.image(cx, armY + 128, 'm04_crane_base').setDepth(2);
    const arm = this.scene.add.image(cx + 30, armY - 12, 'm04_crane_arm').setDepth(3);
    const hook = this.scene.add.image(minX, armY + 24, 'm04_crane_hook').setDepth(9);
    this.visuals.push(base, arm);
    const anchor: WebAnchor = { buildingId: this.nextAnchorGroupId++, x: minX, y: armY + 42 };
    this.anchors.push(anchor);
    this.craneHooks.push({ sprite: hook, anchor, minX, maxX, speed, dir: 1 });
  }

  private addSuspendedPlatform(x: number, y: number, spanX: number, spanY: number, speed: number): void {
    const sprite = this.scene.add.image(x, y, 'm04_suspended_platform').setDepth(8);
    const body = this.scene.matter.add.rectangle(x, y + 8, 116, 14, { isStatic: true, friction: 0, label: 'platform' });
    this.movingPlatforms.push({
      sprite,
      body,
      originX: x,
      originY: y,
      spanX,
      spanY,
      speed,
      phase: Math.random() * Math.PI * 2,
      halfW: 58,
      topOffset: 8,
      prevX: x,
      prevY: y,
    });
  }

  private addVerticalLift(x: number, y: number, spanY: number): void {
    const sprite = this.scene.add.image(x, y, 'm04_construction_lift').setDepth(8);
    const body = this.scene.matter.add.rectangle(x, y + 36, 84, 14, { isStatic: true, friction: 0, label: 'platform' });
    this.movingPlatforms.push({
      sprite,
      body,
      originX: x,
      originY: y,
      spanX: 0,
      spanY,
      speed: 1.5,
      phase: 0,
      halfW: 42,
      topOffset: 36,
      prevX: x,
      prevY: y,
    });
  }

  private addCollapsingPlatform(x: number, y: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm04_collapse_platform', 0).setDepth(8);
    const body = this.scene.matter.add.rectangle(x, y - 4, 60, 14, { isStatic: true, friction: 0, label: 'platform' });
    this.collapsePlatforms.push({ sprite, body, x, y: y - 4, state: 'solid', timerMs: 0 });
  }

  private addSwingingLoad(pivotX: number, pivotY: number, ropeLen: number, speed: number): void {
    const cable = this.scene.add.line(0, 0, pivotX, pivotY, pivotX, pivotY + ropeLen, 0x8e96a2, 0.9).setOrigin(0, 0).setDepth(7);
    const sprite = this.scene.add.image(pivotX, pivotY + ropeLen, 'm04_steel_load').setDepth(14);
    this.steelLoads.push({ sprite, cable, pivotX, pivotY, ropeLen, amp: 0.65, speed, phase: Math.random() * Math.PI * 2 });
  }

  private addFallingDebris(x: number, y: number): void {
    const warn = this.scene.add.rectangle(x, y + 18, 18, 18, 0xff6820, 0.9).setStrokeStyle(2, 0xffe048).setDepth(17).setVisible(false);
    const sprite = this.scene.add.image(x, y, 'm04_debris_pack', 0).setDepth(16).setVisible(false);
    this.debrisList.push({ sprite, warn, originX: x, originY: y, vy: 0, state: 'idle', timerMs: 0 });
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
    const sprite = this.scene.add.image(x, roofY, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0xffe048);
    this.checkpoints.push({ x, y: roofY, sprite, activated: false });
  }

  private spawnGoal(x: number, roofY: number): void {
    const cont = this.scene.add.container(x, roofY).setDepth(14);
    const pole = this.scene.add.rectangle(0, -48, 6, 96, 0xffe048);
    const banner = this.scene.add.rectangle(18, -82, 34, 22, 0x34d068).setStrokeStyle(2, 0xffffff);
    const label = this.scene.add.bitmapText(0, -108, 'font', 'GOAL').setOrigin(0.5).setTint(0xffd02c);
    cont.add([pole, banner, label]);
    this.goalMarker = { x, y: roofY, visual: cont };
  }
}
