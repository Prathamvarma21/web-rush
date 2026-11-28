import Phaser from 'phaser';
import type { WebAnchor } from '../physics/webAnchorMath';
import type { CollectibleItem, CheckpointMarker } from '../generators/CityGenerator';

interface MovingVertPlatform {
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

interface RetractPlatform {
  sprite: Phaser.GameObjects.Sprite;
  body: MatterJS.BodyType;
  x: number;
  y: number;
  phase: number;
  extended: boolean;
}

interface CrackedLedge {
  sprite: Phaser.GameObjects.Sprite;
  body: MatterJS.BodyType;
  x: number;
  y: number;
  state: 'solid' | 'cracking' | 'broken';
  timerMs: number;
}

interface FallingPanel {
  sprite: Phaser.GameObjects.Image;
  x: number;
  baseY: number;
  vy: number;
  active: boolean;
  cooldownMs: number;
}

export const M05_PIXELS_PER_METER = 12;
const TARGET_METERS = 1000;
const START_Y = 500;
const TOP_Y = START_Y - TARGET_METERS * M05_PIXELS_PER_METER; // -11500

/**
 * Mission 05: HIGH RISE (1000m vertical climbing mission)
 * Climb up a luxury skyscraper through lavender sunset clouds:
 * - Wall climbing, wall jumping & upward web swinging
 * - Window-cleaner platforms, vertical maintenance elevators
 * - Retractable platforms, cracked ledges & falling facade panels
 * - Height-based checkpoints & vertical progress bar up to the 1000m Tower Crown
 */
export class Mission05HighRise {
  private readonly scene: Phaser.Scene;

  private readonly sky: Phaser.GameObjects.TileSprite;
  private readonly bgFar: Phaser.GameObjects.TileSprite;
  private readonly bgMid: Phaser.GameObjects.TileSprite;
  private readonly cloudLayer: Phaser.GameObjects.TileSprite;

  private readonly progressTrack: Phaser.GameObjects.Rectangle;
  private readonly progressFill: Phaser.GameObjects.Rectangle;
  private readonly progressMarker: Phaser.GameObjects.Rectangle;

  private readonly anchors: WebAnchor[] = [];
  private readonly bodies: MatterJS.BodyType[] = [];
  private readonly visuals: Phaser.GameObjects.GameObject[] = [];
  private readonly collectibles: CollectibleItem[] = [];
  private readonly checkpoints: CheckpointMarker[] = [];
  private readonly movingPlats: MovingVertPlatform[] = [];
  private readonly retractPlats: RetractPlatform[] = [];
  private readonly crackedLedges: CrackedLedge[] = [];
  private readonly fallingPanels: FallingPanel[] = [];

  private goalBeacon: { x: number; y: number; sprite: Phaser.GameObjects.Image } | null = null;
  private nextCollectId = 1;
  private nextAnchorGroupId = 1;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    this.sky = scene.add.tileSprite(0, 0, w, h, 'm05_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-40);
    this.sky.tileScaleX = 0.7;
    this.sky.tileScaleY = h / 1024;

    this.bgFar = scene.add.tileSprite(0, 0, w, h, 'm05_bg_far').setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.bgFar.tileScaleX = 0.75;
    this.bgFar.tileScaleY = 0.85;

    this.bgMid = scene.add.tileSprite(0, 0, w, h, 'm05_bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(-20);
    this.bgMid.tileScaleX = 0.75;
    this.bgMid.tileScaleY = 0.85;

    this.cloudLayer = scene.add
      .tileSprite(0, 0, w, h, 'm05_cloud_layer')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-10)
      .setAlpha(0.75);
    this.cloudLayer.tileScaleX = 0.75;
    this.cloudLayer.tileScaleY = 0.85;

    // Vertical progress bar on right HUD edge
    const barH = 140;
    const barX = w - 10;
    const barY = Math.round(h * 0.34);
    this.progressTrack = scene.add.rectangle(barX, barY, 6, barH, 0x161028, 0.8).setStrokeStyle(1, 0xffc438).setScrollFactor(0).setDepth(96);
    this.progressFill = scene.add.rectangle(barX, barY + barH / 2, 4, 2, 0xffd02c).setOrigin(0.5, 1).setScrollFactor(0).setDepth(97);
    this.progressMarker = scene.add.rectangle(barX, barY + barH / 2, 8, 4, 0x68ff9a).setScrollFactor(0).setDepth(98);

    this.buildTowerCourse();
  }

  getStartingHeroPos(): { x: number; y: number } {
    return { x: 180, y: START_Y - 26 };
  }

  getAnchors(): readonly WebAnchor[] {
    return this.anchors;
  }

  ensureGeneratedUntil(_targetX: number): void {}
  pruneBehind(_minX: number): void {}

  resize(w: number, h: number): void {
    this.sky.setSize(w, h);
    this.sky.tileScaleY = h / 1024;
    this.bgFar.setSize(w, h);
    this.bgMid.setSize(w, h);
    this.cloudLayer.setSize(w, h);
    const barX = w - 10;
    const barY = Math.round(h * 0.34);
    this.progressTrack.setPosition(barX, barY);
    this.progressFill.setPosition(barX, barY + 70);
  }

  update(
    dtMs: number,
    timeSec: number,
    camScrollY: number,
    hero: {
      sprite: Phaser.Physics.Matter.Sprite;
      body: MatterJS.BodyType;
      isGrounded: () => boolean;
      isDead: () => boolean;
      takeDamage: (amt: number, knockX: number) => boolean;
    },
    maxHeightMeters: number,
    onHeroHit: (died: boolean) => void,
  ): void {
    const dt = dtMs / 1000;
    this.bgFar.tilePositionY = camScrollY * 0.14;
    this.bgMid.tilePositionY = camScrollY * 0.32;
    this.cloudLayer.tilePositionY = camScrollY * 0.55;
    this.cloudLayer.tilePositionX = timeSec * 12;

    // Update vertical progress bar
    const pct = Phaser.Math.Clamp(maxHeightMeters / TARGET_METERS, 0, 1);
    const barH = 140;
    this.progressFill.height = Math.max(2, Math.round(barH * pct));
    this.progressMarker.y = this.progressTrack.y + barH / 2 - Math.round(barH * pct);

    const MatterBody = (Phaser.Physics.Matter as unknown as {
      Matter: { Body: { setPosition: (b: MatterJS.BodyType, pos: { x: number; y: number }) => void } };
    }).Matter.Body;

    // 1. Moving elevators & window-cleaner platforms
    for (const mp of this.movingPlats) {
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

    // 2. Retractable wall platforms
    for (const rp of this.retractPlats) {
      const cycle = (timeSec * 0.9 + rp.phase) % 4;
      const nowExtended = cycle < 2.6;
      if (nowExtended !== rp.extended) {
        rp.extended = nowExtended;
        rp.sprite.setFrame(nowExtended ? 0 : 3);
        MatterBody.setPosition(rp.body, { x: rp.x, y: nowExtended ? rp.y : rp.y + 50000 });
      }
    }

    // 3. Cracked ledges
    for (const cl of this.crackedLedges) {
      if (cl.state === 'solid') {
        if (
          !hero.isDead() &&
          hero.isGrounded() &&
          Math.abs(hero.sprite.x - cl.x) <= 34 &&
          Math.abs(hero.sprite.y + 16 - (cl.y - 6)) <= 14
        ) {
          cl.state = 'cracking';
          cl.timerMs = 620;
          cl.sprite.play('m05_crack_anim');
        }
      } else if (cl.state === 'cracking') {
        cl.timerMs -= dtMs;
        if (cl.timerMs <= 0) {
          cl.state = 'broken';
          cl.timerMs = 2400;
          cl.sprite.setVisible(false);
          MatterBody.setPosition(cl.body, { x: cl.x, y: cl.y + 50000 });
        }
      } else {
        cl.timerMs -= dtMs;
        if (cl.timerMs <= 0) {
          cl.state = 'solid';
          cl.sprite.setTexture('m05_cracked_ledge', 0).setVisible(true);
          MatterBody.setPosition(cl.body, { x: cl.x, y: cl.y });
        }
      }
    }

    // 4. Falling facade panels
    for (const fp of this.fallingPanels) {
      if (!fp.active) {
        if (Math.abs(hero.sprite.y - fp.baseY) < 280) {
          fp.cooldownMs -= dtMs;
          if (fp.cooldownMs <= 0) {
            fp.active = true;
            fp.vy = 140;
            fp.sprite.setPosition(fp.x, fp.baseY - 260).setVisible(true);
          }
        }
      } else {
        fp.vy = Math.min(340, fp.vy + 220 * dt);
        fp.sprite.y += fp.vy * dt;
        if (!hero.isDead() && Phaser.Math.Distance.Between(hero.sprite.x, hero.sprite.y, fp.sprite.x, fp.sprite.y) < 18) {
          fp.active = false;
          fp.cooldownMs = 2600;
          fp.sprite.setVisible(false);
          const died = hero.takeDamage(28, hero.sprite.x < 180 ? 3.2 : -3.2);
          onHeroHit(died);
          continue;
        }
        if (fp.sprite.y > fp.baseY + 260) {
          fp.active = false;
          fp.cooldownMs = 2400;
          fp.sprite.setVisible(false);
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
      if (!cp.activated && heroY <= cp.y + 18) {
        cp.activated = true;
        cp.sprite.setTint(0x68ff9a);
        onCheckpoint(cp.x, cp.y);
      }
    }
    if (this.goalBeacon && heroY <= this.goalBeacon.y + 42 && Math.abs(heroX - this.goalBeacon.x) < 140) {
      onGoal();
    }
  }

  destroy(): void {
    this.sky.destroy();
    this.bgFar.destroy();
    this.bgMid.destroy();
    this.cloudLayer.destroy();
    this.progressTrack.destroy();
    this.progressFill.destroy();
    this.progressMarker.destroy();
    for (const v of this.visuals) v.destroy();
    for (const c of this.collectibles) c.sprite.destroy();
    for (const cp of this.checkpoints) cp.sprite.destroy();
    for (const fp of this.fallingPanels) fp.sprite.destroy();
    const world = this.scene.matter?.world as (Phaser.Physics.Matter.World & { localWorld?: unknown }) | undefined;
    const canRemove = Boolean(world && world.localWorld);
    for (const mp of this.movingPlats) {
      mp.sprite.destroy();
      if (canRemove) world!.remove(mp.body);
    }
    for (const rp of this.retractPlats) {
      rp.sprite.destroy();
      if (canRemove) world!.remove(rp.body);
    }
    for (const cl of this.crackedLedges) {
      cl.sprite.destroy();
      if (canRemove) world!.remove(cl.body);
    }
    if (canRemove) {
      for (const b of this.bodies) world!.remove(b);
    }
    this.goalBeacon?.sprite.destroy();
  }

  private buildTowerCourse(): void {
    // Base starting podium
    this.addLedge(180, START_Y, 220, 1);

    // Continuous climbable left & right skyscraper walls from START_Y+128 up to TOP_Y+128
    const wallH = START_Y - TOP_Y + 64;
    const wallCenterY = (START_Y + TOP_Y) / 2;
    this.bodies.push(
      this.scene.matter.add.rectangle(24, wallCenterY, 48, wallH, { isStatic: true, friction: 0, label: 'wall' }),
      this.scene.matter.add.rectangle(336, wallCenterY, 48, wallH, { isStatic: true, friction: 0, label: 'wall' }),
    );

    // Tile luxury skyscraper wall visuals every 64px vertically
    for (let y = START_Y; y >= TOP_Y + 64; y -= 64) {
      const idx = Math.abs(Math.round(y / 64));
      const tex = idx % 8 < 4 ? 'm05_tower_wall' : 'm05_tower_glass';
      this.visuals.push(
        this.scene.add.image(0, y, tex, idx % 6).setOrigin(0, 1).setDepth(4),
        this.scene.add.image(312, y, 'm05_tower_corners', 0).setOrigin(0, 1).setDepth(4),
      );
      if (idx % 4 === 0) {
        this.visuals.push(this.scene.add.image(60, y - 16, 'm05_ventilation_pack', idx % 4).setDepth(5));
      }
    }

    // Climb steps every ~105px vertically (reachable by jump, double jump, wall climb, or upward web swing)
    let step = 0;
    for (let y = START_Y - 105; y > TOP_Y + 140; y -= 105) {
      step++;
      const x = step % 2 === 1 ? 104 : 254;

      if (step % 9 === 0) {
        // Vertical maintenance elevator
        this.addElevator(180, y, 48);
      } else if (step % 7 === 0) {
        // Suspended window-cleaner platform
        this.addWindowCleaner(180, y, 56);
      } else if (step % 6 === 0) {
        // Retractable wall ledge
        this.addRetractable(x, y, step * 0.7);
      } else if (step % 5 === 0) {
        // Cracked ledge
        this.addCrackedLedge(x, y);
      } else {
        // Solid climbing ledge
        this.addLedge(x, y, 88, step % 4);
      }

      // Upward web anchor every step
      this.anchors.push({ buildingId: this.nextAnchorGroupId++, x: step % 2 === 1 ? 260 : 100, y: y - 78 });

      // Collectible coin on alternating steps
      if (step % 2 === 0) {
        const coin = this.scene.add.sprite(180, y - 34, 'collectibles', 0).setScale(0.7).setDepth(12);
        coin.play('coin_spin');
        this.collectibles.push({ id: this.nextCollectId++, kind: 'coin', sprite: coin, collected: false });
      }

      // Falling facade panel hazard in upper half
      if (step > 30 && step % 12 === 0) {
        this.fallingPanels.push({
          sprite: this.scene.add.image(180, y - 200, 'm05_falling_panel', step % 4).setDepth(16).setVisible(false),
          x: step % 2 === 0 ? 150 : 210,
          baseY: y,
          vy: 0,
          active: false,
          cooldownMs: 900,
        });
      }

      // Height-based checkpoints every 250m (~28 steps)
      if (step % 28 === 0) {
        this.addCheckpoint(180, y - 8);
      }
    }

    // Final 1000m Tower Crown & golden completion beacon
    this.visuals.push(this.scene.add.image(180, TOP_Y + 42, 'm05_tower_crown').setDepth(7));
    this.bodies.push(
      this.scene.matter.add.rectangle(180, TOP_Y + 12, 240, 16, { isStatic: true, friction: 0, label: 'building' }),
    );
    const beacon = this.scene.add.image(180, TOP_Y - 26, 'm05_finish_beacon').setDepth(14);
    this.goalBeacon = { x: 180, y: TOP_Y, sprite: beacon };
  }

  private addLedge(x: number, y: number, width: number, frame: number): void {
    const img = this.scene.add.image(x, y, 'm05_climbing_ledges', frame).setDisplaySize(width, 28).setDepth(7);
    this.visuals.push(img);
    this.bodies.push(
      this.scene.matter.add.rectangle(x, y - 4, width, 14, { isStatic: true, friction: 0, label: 'platform' }),
    );
  }

  private addWindowCleaner(x: number, y: number, spanX: number): void {
    const sprite = this.scene.add.image(x, y, 'm05_window_cleaner').setDepth(8);
    const body = this.scene.matter.add.rectangle(x, y + 6, 114, 14, { isStatic: true, friction: 0, label: 'platform' });
    this.movingPlats.push({
      sprite,
      body,
      originX: x,
      originY: y,
      spanX,
      spanY: 0,
      speed: 1.5,
      phase: Math.random() * Math.PI * 2,
      halfW: 57,
      topOffset: 6,
      prevX: x,
      prevY: y,
    });
  }

  private addElevator(x: number, y: number, spanY: number): void {
    const sprite = this.scene.add.image(x, y, 'm05_elevator_platform').setDepth(8);
    const body = this.scene.matter.add.rectangle(x, y + 20, 80, 14, { isStatic: true, friction: 0, label: 'platform' });
    this.movingPlats.push({
      sprite,
      body,
      originX: x,
      originY: y,
      spanX: 0,
      spanY,
      speed: 1.4,
      phase: 0,
      halfW: 40,
      topOffset: 20,
      prevX: x,
      prevY: y,
    });
  }

  private addRetractable(x: number, y: number, phase: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm05_retractable_platform', 0).setDepth(8);
    const body = this.scene.matter.add.rectangle(x, y - 2, 64, 14, { isStatic: true, friction: 0, label: 'platform' });
    this.retractPlats.push({ sprite, body, x, y: y - 2, phase, extended: true });
  }

  private addCrackedLedge(x: number, y: number): void {
    const sprite = this.scene.add.sprite(x, y, 'm05_cracked_ledge', 0).setDepth(8);
    const body = this.scene.matter.add.rectangle(x, y - 2, 64, 14, { isStatic: true, friction: 0, label: 'platform' });
    this.crackedLedges.push({ sprite, body, x, y: y - 2, state: 'solid', timerMs: 0 });
  }

  private addCheckpoint(x: number, y: number): void {
    const sprite = this.scene.add.image(x, y, 'prop_antenna', 0).setOrigin(0.5, 1).setDepth(11).setTint(0xffd02c);
    this.checkpoints.push({ x, y, sprite, activated: false });
  }
}
