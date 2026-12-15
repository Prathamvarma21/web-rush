import Phaser from 'phaser';
import { PHYSICS } from '../config/gameConfig';
import { computeInitialRopeLength, selectBestAnchor, type WebAnchor } from './webAnchorMath';

export interface WebAttachResult {
  anchor: WebAnchor;
  ropeLength: number;
}

export class WebSwinger {
  private readonly scene: Phaser.Scene;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private constraint: MatterJS.ConstraintType | null = null;
  private anchor: WebAnchor | null = null;
  private ropeLength = 120;
  private shootTimerMs = 0;
  private ropeStyle: 'web' | 'elastic' = 'web';

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.gfx = scene.add.graphics().setDepth(18);
  }

  setRopeStyle(style: 'web' | 'elastic'): void {
    this.ropeStyle = style;
  }

  isAttached(): boolean {
    return this.constraint !== null && this.anchor !== null;
  }

  getAnchor(): WebAnchor | null {
    return this.anchor;
  }

  getRopeLength(): number {
    return this.ropeLength;
  }

  isShootingAnim(): boolean {
    return this.shootTimerMs > 0;
  }

  tryAttach(
    body: MatterJS.BodyType,
    facing: 1 | -1,
    anchors: readonly WebAnchor[],
  ): WebAttachResult | null {
    const chosen = selectBestAnchor(
      body.position.x,
      body.position.y,
      facing,
      body.velocity.x,
      body.velocity.y,
      anchors,
    );
    if (!chosen) return null;

    this.detach(body, false);

    this.ropeLength = computeInitialRopeLength(body.position.x, body.position.y, chosen.x, chosen.y);
    this.anchor = chosen;
    this.shootTimerMs = 95;

    this.constraint = this.scene.matter.add.worldConstraint(body, this.ropeLength, 0.92, {
      pointA: { x: chosen.x, y: chosen.y },
      pointB: { x: 0, y: 0 },
      damping: 0.03,
    });

    return { anchor: chosen, ropeLength: this.ropeLength };
  }

  update(
    dtMs: number,
    body: MatterJS.BodyType,
    handWorld: { x: number; y: number },
    moveDir: number,
    reelUp: boolean,
  ): void {
    if (this.shootTimerMs > 0) {
      this.shootTimerMs = Math.max(0, this.shootTimerMs - dtMs);
    }

    this.gfx.clear();
    if (!this.constraint || !this.anchor) return;

    // Follow dynamic moving anchors (e.g., moving crane hooks)
    if (this.constraint.pointA) {
      this.constraint.pointA.x = this.anchor.x;
      this.constraint.pointA.y = this.anchor.y;
    }

    const dx = body.position.x - this.anchor.x;
    const dy = body.position.y - this.anchor.y;
    const dist = Math.hypot(dx, dy) || 1;

    // Optional upward reel-in when holding climb/up while swinging
    if (reelUp && this.ropeLength > PHYSICS.webMinLength) {
      this.ropeLength = Math.max(PHYSICS.webMinLength, this.ropeLength - PHYSICS.webReelSpeed * (dtMs / 16.67));
      this.constraint.length = this.ropeLength;
    }

    // Tension-only rope constraint: slack when closer than ropeLength, taut when extended
    if (dist >= this.ropeLength - 2) {
      this.constraint.stiffness = 0.92;
      this.constraint.length = this.ropeLength;
    } else {
      this.constraint.stiffness = 0.0005;
    }

    // Tangential swing pumping (perpendicular to rope vector)
    if (moveDir !== 0) {
      // Tangent pointing right-downward around pendulum arc
      const tx = -dy / dist;
      const ty = dx / dist;
      const dirSign = tx >= 0 ? moveDir : -moveDir;
      const MatterLib = (Phaser.Physics.Matter as unknown as { Matter: { Body: { applyForce: (b: MatterJS.BodyType, pos: { x: number; y: number }, force: { x: number; y: number }) => void } } }).Matter;
      MatterLib.Body.applyForce(body, body.position, {
        x: tx * dirSign * PHYSICS.webPumpForce,
        y: ty * dirSign * PHYSICS.webPumpForce,
      });
    }

    // Clamp max swinging speed so physics stays stable and controllable
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    if (speed > PHYSICS.maxSwingSpeed) {
      const scale = PHYSICS.maxSwingSpeed / speed;
      this.scene.matter.setVelocity(body, body.velocity.x * scale, body.velocity.y * scale);
    }

    // Render crisp pixel-style white web line from hero's exact hand to building anchor
    this.drawPixelWeb(handWorld.x, handWorld.y, this.anchor.x, this.anchor.y);
  }

  detach(body: MatterJS.BodyType, applyReleaseBoost = true): boolean {
    const wasAttached = this.constraint !== null;
    if (this.constraint && this.scene.matter?.world) {
      this.scene.matter.world.removeConstraint(this.constraint);
    }
    this.constraint = null;
    this.anchor = null;
    this.shootTimerMs = 0;
    this.gfx.clear();

    if (wasAttached && applyReleaseBoost) {
      // Preserve momentum and give a crisp slight upward pop when releasing with forward speed
      const vx = body.velocity.x;
      const vy = body.velocity.y;
      if (Math.abs(vx) > 2.2 && vy < 1.2) {
        this.scene.matter.setVelocity(body, vx * 1.05, Math.min(vy - 1.15, -3.2));
      }
    }
    return wasAttached;
  }

  private drawPixelWeb(x0: number, y0: number, x1: number, y1: number): void {
    const px0 = Math.round(x0);
    const py0 = Math.round(y0);
    const px1 = Math.round(x1);
    const py1 = Math.round(y1);

    if (this.ropeStyle === 'elastic') {
      // Gear 5 Luffy: thick elastic rubber arm with dark outline & fist at anchor
      this.gfx.lineStyle(6, 0x10121c, 1);
      this.gfx.beginPath();
      this.gfx.moveTo(px0, py0);
      this.gfx.lineTo(px1, py1);
      this.gfx.strokePath();

      this.gfx.lineStyle(4, 0xf8f0dc, 1);
      this.gfx.beginPath();
      this.gfx.moveTo(px0, py0);
      this.gfx.lineTo(px1, py1);
      this.gfx.strokePath();

      this.gfx.fillStyle(0x10121c, 1);
      this.gfx.fillRect(px1 - 5, py1 - 5, 10, 10);
      this.gfx.fillStyle(0xf8f0dc, 1);
      this.gfx.fillRect(px1 - 4, py1 - 4, 8, 8);
      return;
    }

    // Subtle dark pixel shadow line + crisp white main line (1-2px retro style)
    this.gfx.lineStyle(2, 0xc4e8f2, 0.85);
    this.gfx.beginPath();
    this.gfx.moveTo(px0, py0 + 1);
    this.gfx.lineTo(px1, py1 + 1);
    this.gfx.strokePath();

    this.gfx.lineStyle(2, 0xffffff, 1);
    this.gfx.beginPath();
    this.gfx.moveTo(px0, py0);
    this.gfx.lineTo(px1, py1);
    this.gfx.strokePath();

    // Small web anchor knot
    this.gfx.fillStyle(0xffffff, 1);
    this.gfx.fillRect(px1 - 2, py1 - 2, 4, 4);
  }

  destroy(): void {
    if (this.constraint && this.scene.matter?.world) {
      this.scene.matter.world.removeConstraint(this.constraint);
    }
    this.constraint = null;
    this.anchor = null;
    this.gfx.destroy();
  }
}
