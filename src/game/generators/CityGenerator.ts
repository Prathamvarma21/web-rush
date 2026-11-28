import Phaser from 'phaser';
import { ROOFTOP_PROP_KEYS } from '../config/assetManifest';
import type { ThemeDef } from '../config/themes';
import type { WebAnchor } from '../physics/webAnchorMath';
import { EnemyManager } from '../entities/Enemy';
import { planNextBuilding, seededRng, type BuildingPlan } from './cityMath';

export interface CollectibleItem {
  id: number;
  kind: 'coin' | 'energy' | 'heart' | 'star';
  sprite: Phaser.GameObjects.Sprite;
  collected: boolean;
}

export interface CheckpointMarker {
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  activated: boolean;
}

interface BuildingChunk {
  plan: BuildingPlan;
  visuals: Phaser.GameObjects.GameObject[];
  bodies: MatterJS.BodyType[];
  anchors: WebAnchor[];
}

const PIXELS_PER_METER = 24;

export class CityGenerator {
  private readonly scene: Phaser.Scene;
  private readonly theme: ThemeDef;
  private readonly enemyMgr: EnemyManager;
  private readonly rng: () => number;

  private readonly chunks: BuildingChunk[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];
  private readonly anchors: WebAnchor[] = [];

  private nextId = 1;
  private nextCollectId = 1;
  private frontierX = 0;
  private lastRoofY = 450;
  private nextCheckpointMeters = 160;
  private goalSpawned = false;
  private goalMarker: { x: number; y: number; visual: Phaser.GameObjects.Container } | null = null;

  private readonly targetMeters: number | null;
  private readonly hasEnemies: boolean;
  private readonly enemyRate: number;
  private readonly gapScale: number;

  constructor(
    scene: Phaser.Scene,
    theme: ThemeDef,
    enemyMgr: EnemyManager,
    opts: {
      seed: number;
      targetMeters: number | null;
      hasEnemies: boolean;
      enemyRate: number;
      gapScale: number;
    },
  ) {
    this.scene = scene;
    this.theme = theme;
    this.enemyMgr = enemyMgr;
    this.rng = seededRng(opts.seed);
    this.targetMeters = opts.targetMeters;
    this.hasEnemies = opts.hasEnemies;
    this.enemyRate = opts.enemyRate;
    this.gapScale = opts.gapScale;
  }

  getAnchors(): readonly WebAnchor[] {
    return this.anchors;
  }

  getStartingHeroPos(): { x: number; y: number } {
    const first = this.chunks[0];
    if (!first) return { x: 120, y: 390 };
    return { x: first.plan.x + 96, y: first.plan.roofY - 26 };
  }

  ensureGeneratedUntil(targetX: number): void {
    while (this.frontierX < targetX) {
      const meters = this.frontierX / PIXELS_PER_METER;
      const difficulty = Math.min(1, meters / 1400);
      const plan = planNextBuilding(
        this.nextId++,
        this.frontierX,
        this.lastRoofY,
        difficulty,
        this.gapScale,
        this.rng,
      );
      this.spawnBuilding(plan);
      this.frontierX = plan.x + plan.width;
      this.lastRoofY = plan.roofY;

      if (this.targetMeters !== null && !this.goalSpawned && this.frontierX >= this.targetMeters * PIXELS_PER_METER) {
        this.spawnGoal(plan.x + plan.width * 0.65, plan.roofY);
        this.goalSpawned = true;
      }
    }
  }

  private spawnBuilding(plan: BuildingPlan): void {
    const visuals: Phaser.GameObjects.GameObject[] = [];
    const bodies: MatterJS.BodyType[] = [];
    const localAnchors: WebAnchor[] = [];
    const tint = this.theme.buildingTint;

    if (plan.kind === 'tiled') {
      const bodyH = plan.height;
      // Seamless brick facade tiled across width & height
      const wall = this.scene.add
        .tileSprite(plan.x, plan.roofY + 24, plan.width, bodyH, 'tile_brick_window')
        .setOrigin(0, 0)
        .setTint(tint)
        .setDepth(5);
      visuals.push(wall);

      // Left & right decorative vertical edges
      const edgeFrameL = plan.id % 2 === 0 ? 0 : 2;
      const edgeFrameR = edgeFrameL + 1;
      for (let ey = plan.roofY + 24; ey < plan.roofY + bodyH; ey += 32) {
        const el = this.scene.add.image(plan.x - 16, ey, 'tile_building_edges', edgeFrameL).setOrigin(0, 0).setTint(tint).setDepth(6);
        const er = this.scene.add.image(plan.x + plan.width - 16, ey, 'tile_building_edges', edgeFrameR).setOrigin(0, 0).setTint(tint).setDepth(6);
        visuals.push(el, er);
      }

      // Rooftop cornice cap (tiles 3..5 decorative or 0..2 straight)
      const deco = plan.id % 2 === 1 ? 3 : 0;
      const tiles = Math.max(2, Math.round(plan.width / 32));
      for (let t = 0; t < tiles; t++) {
        const frame = t === 0 ? deco : t === tiles - 1 ? deco + 2 : deco + 1;
        const cap = this.scene.add
          .image(plan.x + t * 32, plan.roofY, 'tile_rooftop_cornice', frame)
          .setOrigin(0, 0)
          .setTint(tint)
          .setDepth(7);
        visuals.push(cap);
      }

      const mainBody = this.scene.matter.add.rectangle(
        plan.x + plan.width / 2,
        plan.roofY + bodyH / 2 + 12,
        plan.width,
        bodyH + 24,
        { isStatic: true, friction: 0, restitution: 0, label: 'building' },
      );
      bodies.push(mainBody);
    } else if (plan.kind === 'construction') {
      const img = this.scene.add
        .image(plan.x, plan.roofY, 'building_construction')
        .setOrigin(0, 0)
        .setTint(tint)
        .setDepth(6);
      visuals.push(img);

      // Solid horizontal concrete slabs so player can drop/swing through open bays!
      const slabYs = [plan.roofY, ...plan.extraPlatformYs];
      for (const sy of slabYs) {
        const slab = this.scene.matter.add.rectangle(
          plan.x + plan.width / 2,
          sy + 7,
          plan.width - 8,
          14,
          { isStatic: true, friction: 0, restitution: 0, label: 'platform' },
        );
        bodies.push(slab);
      }
      // Left/right exterior steel columns allow wall climbing
      const colL = this.scene.matter.add.rectangle(plan.x + 16, plan.roofY + 256, 12, 512, {
        isStatic: true,
        friction: 0,
        label: 'wall',
      });
      const colR = this.scene.matter.add.rectangle(plan.x + plan.width - 16, plan.roofY + 256, 12, 512, {
        isStatic: true,
        friction: 0,
        label: 'wall',
      });
      bodies.push(colL, colR);
    } else {
      const texKey =
        plan.kind === 'apartment'
          ? 'building_apartment'
          : plan.kind === 'skyscraper'
            ? 'building_skyscraper'
            : plan.kind === 'commercial'
              ? 'building_commercial'
              : plan.kind === 'sandstone'
                ? 'building_sandstone'
                : 'building_warehouse';

      const img = this.scene.add.image(plan.x, plan.roofY, texKey).setOrigin(0, 0).setTint(tint).setDepth(5);
      visuals.push(img);

      // Extend below screen bottom so tall screens/falls always show solid brick walls
      const padH = 540;
      const fill = this.scene.add
        .tileSprite(plan.x + 4, plan.roofY + plan.height, plan.width - 8, padH, 'tile_brick_wall')
        .setOrigin(0, 0)
        .setTint(tint)
        .setDepth(4);
      visuals.push(fill);

      const totalH = plan.height + padH;
      const rect = this.scene.matter.add.rectangle(
        plan.x + plan.width / 2,
        plan.roofY + totalH / 2,
        plan.width - 6,
        totalH,
        { isStatic: true, friction: 0, restitution: 0, label: 'building' },
      );
      bodies.push(rect);
    }

    // Add valid web anchor points strictly on real visible building walls/cornices
    const addAnchor = (ax: number, ay: number) => {
      const a: WebAnchor = { x: ax, y: ay, buildingId: plan.id };
      localAnchors.push(a);
      this.anchors.push(a);
    };
    addAnchor(plan.x + 14, plan.roofY + 14);
    addAnchor(plan.x + plan.width - 14, plan.roofY + 14);
    if (plan.kind === 'skyscraper' || plan.kind === 'sandstone') {
      addAnchor(plan.x + 14, plan.roofY + 72);
    }

    // Tall visible brick anchor towers positioned slightly behind gaps/rooftops
    // so swinging hero always attaches to real brick facades (matching reference!)
    if (plan.gapBefore > 60 || plan.id === 1) {
      const towerCenterX = plan.id === 1 ? plan.x + plan.width - 36 : plan.x - plan.gapBefore * 0.32;
      const towerW = 64;
      const towerTopY = Math.min(plan.roofY, this.lastRoofY) - 210;
      const tower = this.scene.add
        .tileSprite(towerCenterX - towerW / 2, towerTopY + 16, towerW, 740, 'tile_brick_window')
        .setOrigin(0, 0)
        .setTint(0xd89672)
        .setDepth(3);
      const capL = this.scene.add
        .image(towerCenterX - towerW / 2, towerTopY, 'tile_rooftop_cornice', 3)
        .setOrigin(0, 0)
        .setTint(0xd89672)
        .setDepth(3);
      const capR = this.scene.add
        .image(towerCenterX - towerW / 2 + 32, towerTopY, 'tile_rooftop_cornice', 5)
        .setOrigin(0, 0)
        .setTint(0xd89672)
        .setDepth(3);
      visuals.push(tower, capL, capR);
      addAnchor(towerCenterX - 10, towerTopY + 86);
      addAnchor(towerCenterX - 10, towerTopY + 146);
    }

    // Optional suspended platform bridge across wide gaps
    if (plan.hasBridge) {
      const bridgeY = Math.min(plan.roofY, this.lastRoofY) + 34;
      const bw = 96;
      const bx = plan.x - plan.gapBefore * 0.5 - bw / 2;
      const isMetal = plan.id % 2 === 0;
      const baseFrame = isMetal ? 0 : 3;
      for (let i = 0; i < 3; i++) {
        const f = i === 0 ? baseFrame : i === 2 ? baseFrame + 2 : baseFrame + 1;
        const pImg = this.scene.add
          .image(bx + i * 32, bridgeY, 'tile_platforms', f)
          .setOrigin(0, 0)
          .setTint(tint)
          .setDepth(8);
        visuals.push(pImg);
      }
      const pBody = this.scene.matter.add.rectangle(bx + bw / 2, bridgeY + 8, bw, 16, {
        isStatic: true,
        friction: 0,
        label: 'platform',
      });
      bodies.push(pBody);
    }

    // Rooftop props (individually cropped textures!)
    if (plan.id > 1 && plan.kind !== 'construction') {
      const propCount = plan.width >= 300 ? 2 : 1;
      for (let p = 0; p < propCount; p++) {
        if (this.rng() > 0.78) continue;
        const px = plan.x + 56 + p * 150 + Math.floor(this.rng() * 44);
        if (px > plan.x + plan.width - 56) continue;
        const key = ROOFTOP_PROP_KEYS[Math.floor(this.rng() * ROOFTOP_PROP_KEYS.length)];
        // Scale 128x128 prop cleanly by 0.5 (64x64) so it matches the 64x64 hero scale!
        const propImg = this.scene.add.image(px, plan.roofY + 2, key).setOrigin(0.5, 1).setScale(0.5).setTint(tint).setDepth(8);
        visuals.push(propImg);
      }
    }

    // Collectibles: rooftop coins + gap swing-arc coins/energy/stars
    this.spawnCollectiblesFor(plan);

    // Enemies
    if (this.hasEnemies && plan.id > 1) {
      if (plan.width >= 220 && this.rng() < this.enemyRate) {
        const ex = plan.x + plan.width * 0.55;
        this.enemyMgr.spawnRobot(ex, plan.roofY, plan.x + 36, plan.x + plan.width - 36, 48 + this.enemyRate * 26);
      }
      if (plan.gapBefore > 95 && this.rng() < this.enemyRate * 0.85) {
        const dx = plan.x - plan.gapBefore * 0.5;
        const dy = Math.min(plan.roofY, this.lastRoofY) - 65;
        if (this.rng() < 0.55) {
          this.enemyMgr.spawnDrone(dx, dy, Math.max(36, plan.gapBefore * 0.35), 55 + this.enemyRate * 25);
        } else {
          this.enemyMgr.spawnWinged(dx, dy - 20, Math.max(46, plan.gapBefore * 0.42), 75 + this.enemyRate * 28);
        }
      }
    }

    // Story / TimeAttack Checkpoints
    const roofMeters = (plan.x + plan.width * 0.4) / PIXELS_PER_METER;
    if (roofMeters >= this.nextCheckpointMeters && (!this.targetMeters || roofMeters < this.targetMeters - 40)) {
      const cx = plan.x + plan.width * 0.4;
      const cpImg = this.scene.add.image(cx, plan.roofY - 14, 'hud_checkpointIcon').setDepth(11);
      this.checkpoints.push({ x: cx, y: plan.roofY - 14, sprite: cpImg, activated: false });
      visuals.push(cpImg);
      this.nextCheckpointMeters += 180;
    }

    this.chunks.push({ plan, visuals, bodies, anchors: localAnchors });
  }

  private spawnCollectiblesFor(plan: BuildingPlan): void {
    const add = (kind: CollectibleItem['kind'], x: number, y: number) => {
      const sprite = this.scene.add.sprite(x, y, 'collectibles', 0).setDepth(14);
      const anim =
        kind === 'coin'
          ? 'collect_coin'
          : kind === 'energy'
            ? 'collect_energy'
            : kind === 'heart'
              ? 'collect_heart'
              : 'collect_star';
      sprite.play(anim);
      this.collectibles.push({ id: this.nextCollectId++, kind, sprite, collected: false });
    };

    // Rooftop coin line
    if (plan.id > 1) {
      const count = 3 + Math.floor(this.rng() * 3);
      const startX = plan.x + 42;
      for (let i = 0; i < count; i++) {
        const cx = startX + i * 28;
        if (cx < plan.x + plan.width - 36) {
          add('coin', cx, plan.roofY - 22);
        }
      }
    }

    // Swing arc coins or energy/star above gap
    if (plan.gapBefore > 90) {
      const arcMidX = plan.x - plan.gapBefore * 0.5;
      const arcLowY = Math.min(plan.roofY, this.lastRoofY) - 42;
      for (let i = -1; i <= 1; i++) {
        add('coin', arcMidX + i * 28, arcLowY + (i === 0 ? 12 : -6));
      }
      if (this.rng() < 0.35) {
        add('energy', arcMidX, arcLowY - 46);
      } else if (this.rng() < 0.16) {
        add('star', arcMidX, arcLowY - 56);
      }
      if (this.rng() < 0.14) {
        add('heart', plan.x + plan.width * 0.75, plan.roofY - 26);
      }
    }
  }

  private spawnGoal(x: number, roofY: number): void {
    const cont = this.scene.add.container(x, roofY).setDepth(12);
    const pole = this.scene.add.rectangle(0, -34, 4, 68, 0xe8eef4);
    const flag = this.scene.add.image(12, -56, 'hud_trophyIcon').setScale(1.2);
    const label = this.scene.add.bitmapText(0, -82, 'font', 'FINISH').setOrigin(0.5);
    cont.add([pole, flag, label]);
    this.goalMarker = { x, y: roofY, visual: cont };
  }

  checkCollectiblesAndProgress(
    heroX: number,
    heroY: number,
    onCollect: (kind: CollectibleItem['kind'], x: number, y: number) => void,
    onCheckpoint: (x: number, y: number) => void,
    onGoalReached: () => void,
  ): void {
    for (const c of this.collectibles) {
      if (c.collected) continue;
      const dx = heroX - c.sprite.x;
      const dy = heroY - c.sprite.y;
      if (dx * dx + dy * dy <= 24 * 24) {
        c.collected = true;
        onCollect(c.kind, c.sprite.x, c.sprite.y);
        c.sprite.destroy();
      }
    }

    for (const cp of this.checkpoints) {
      if (cp.activated) continue;
      if (Math.abs(heroX - cp.x) < 28 && Math.abs(heroY - cp.y) < 55) {
        cp.activated = true;
        cp.sprite.setTint(0x68ff9a);
        onCheckpoint(cp.x, cp.y - 16);
      }
    }

    if (this.goalMarker && heroX >= this.goalMarker.x - 18) {
      onGoalReached();
    }
  }

  pruneBehind(minX: number): void {
    const world = this.scene.matter?.world;
    while (this.chunks.length > 0 && this.chunks[0].plan.x + this.chunks[0].plan.width < minX) {
      const old = this.chunks.shift()!;
      for (const v of old.visuals) v.destroy();
      if (world) {
        for (const b of old.bodies) world.remove(b);
      }
      for (const a of old.anchors) {
        const idx = this.anchors.indexOf(a);
        if (idx !== -1) this.anchors.splice(idx, 1);
      }
    }
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      if (this.collectibles[i].collected || this.collectibles[i].sprite.x < minX) {
        if (!this.collectibles[i].collected) this.collectibles[i].sprite.destroy();
        this.collectibles.splice(i, 1);
      }
    }
    this.enemyMgr.pruneBefore(minX);
  }

  destroy(): void {
    const world = this.scene.matter?.world as (Phaser.Physics.Matter.World & { localWorld?: unknown }) | undefined;
    const canRemove = Boolean(world && world.localWorld);
    for (const ch of this.chunks) {
      for (const v of ch.visuals) v.destroy();
      if (canRemove) {
        for (const b of ch.bodies) world!.remove(b);
      }
    }
    this.chunks.length = 0;
    this.anchors.length = 0;
    for (const c of this.collectibles) {
      if (!c.collected) c.sprite.destroy();
    }
    this.collectibles.length = 0;
    this.checkpoints.length = 0;
    this.goalMarker?.visual.destroy();
    this.goalMarker = null;
  }
}
