import Phaser from 'phaser';
import { PHYSICS } from '../config/gameConfig';
import { HERO_METRICS } from '../config/assetManifest';
import { getHeroDef, type HeroDef } from '../config/heroRegistry';
import { ensureSkinHeroAssets, heroAnimKey, heroSheetKey } from '../systems/AssetLoader';
import { ensureHeroAnimations, heroAnimName, heroSheetTextureKey } from '../systems/HeroAssetLoader';
import { AudioManager } from '../systems/AudioManager';
import { triggerHaptic } from '../../platform/capacitorBridge';

export interface HeroInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  jumpJustPressed: boolean;
  webPressed: boolean;
  webJustPressed: boolean;
  webJustReleased: boolean;
  attackJustPressed?: boolean;
  specialJustPressed?: boolean;
}

export type HeroStateName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'shoot'
  | 'swing'
  | 'climb'
  | 'slide'
  | 'land'
  | 'power'
  | 'attack'
  | 'special'
  | 'hurt'
  | 'death';

export class Hero {
  readonly sprite: Phaser.Physics.Matter.Sprite;
  readonly body: MatterJS.BodyType;
  private readonly groundSensor: MatterJS.BodyType;
  private readonly leftSensor: MatterJS.BodyType;
  private readonly rightSensor: MatterJS.BodyType;

  private skinId: string;
  readonly heroId: string;
  readonly heroDef: HeroDef;
  private facing: 1 | -1 = 1;
  private groundContacts = 0;
  private leftWallContacts = 0;
  private rightWallContacts = 0;

  private coyoteMs = 0;
  private airJumpsLeft = 1;
  private prevVy = 0;
  private landTimerMs = 0;
  private hurtTimerMs = 0;
  private invulnTimerMs = 0;
  private runDustTimerMs = 0;
  private attackAnimMs = 0;
  private specialAnimMs = 0;
  private powerAnimActive = false;
  private superSaiyan = false;
  private shielded = false;
  private speedMult = 1;
  private state: HeroStateName = 'idle';
  private dead = false;

  health = 100;
  maxHealth = 100;
  lives = 3;
  webEnergy = 100;
  maxEnergy = 100;
  lastSafePos = { x: 140, y: 200 };

  constructor(scene: Phaser.Scene, x: number, y: number, skinId: string, heroId = 'crimson') {
    this.skinId = skinId;
    this.heroId = heroId;
    this.heroDef = getHeroDef(heroId);
    this.maxHealth = this.heroDef.maxHealth;
    this.health = this.maxHealth;
    this.maxEnergy = this.heroDef.energyMax;
    this.webEnergy = this.maxEnergy;

    if (heroId === 'crimson') {
      ensureSkinHeroAssets(scene, skinId);
    } else {
      ensureHeroAnimations(scene, heroId);
    }

    const MatterLib = (Phaser.Physics.Matter as unknown as {
      Matter: {
        Bodies: {
          rectangle: (x: number, y: number, w: number, h: number, opts?: Record<string, unknown>) => MatterJS.BodyType;
        };
        Body: {
          create: (opts: Record<string, unknown>) => MatterJS.BodyType;
        };
      };
    }).Matter;

    const hw = this.heroDef.bodyWidth;
    const hh = this.heroDef.bodyHeight;
    const mainBody = MatterLib.Bodies.rectangle(0, 0, hw, hh, {
      chamfer: { radius: 4 },
      label: 'hero_core',
    });
    this.groundSensor = MatterLib.Bodies.rectangle(0, hh / 2 + 2, hw - 4, 6, {
      isSensor: true,
      label: 'hero_ground',
    });
    this.leftSensor = MatterLib.Bodies.rectangle(-hw / 2 - 2, 0, 5, hh - 8, {
      isSensor: true,
      label: 'hero_wall_left',
    });
    this.rightSensor = MatterLib.Bodies.rectangle(hw / 2 + 2, 0, 5, hh - 8, {
      isSensor: true,
      label: 'hero_wall_right',
    });

    const compound = MatterLib.Body.create({
      parts: [mainBody, this.groundSensor, this.leftSensor, this.rightSensor],
      inertia: Infinity,
      friction: 0,
      frictionStatic: 0,
      frictionAir: 0.008,
      restitution: 0,
    });

    const initTex =
      heroId === 'crimson' ? heroSheetKey('hero_idle', skinId) : heroSheetTextureKey(heroId, 'idle');
    this.sprite = scene.matter.add.sprite(x, y, initTex, 0);
    this.sprite.setExistingBody(compound);
    this.sprite.setPosition(x, y);
    if (heroId === 'crimson') {
      // Align sprite feet (HERO_GROUND_Y = 56) flush with body bottom (center + hh/2 = 38 + 18 = 56)
      this.sprite.setOrigin(0.5, HERO_METRICS.originY / HERO_METRICS.frameHeight);
    } else {
      this.sprite.setOrigin(0.5, 0.54);
      this.sprite.setScale(this.heroDef.visualScale);
    }
    this.sprite.setDepth(20);

    this.body = this.sprite.body as MatterJS.BodyType;
    this.lastSafePos = { x, y };

    this.registerSensorListeners(scene);
    this.playAnim('idle');
  }

  private registerSensorListeners(scene: Phaser.Scene): void {
    const isSolidObstacle = (other: MatterJS.BodyType): boolean => !other.isSensor;

    scene.matter.world.on('collisionstart', (evt: Phaser.Physics.Matter.Events.CollisionStartEvent) => {
      for (const pair of evt.pairs) {
        const a = pair.bodyA;
        const b = pair.bodyB;
        if (a === this.groundSensor && isSolidObstacle(b)) this.groundContacts++;
        else if (b === this.groundSensor && isSolidObstacle(a)) this.groundContacts++;
        if (a === this.leftSensor && isSolidObstacle(b)) this.leftWallContacts++;
        else if (b === this.leftSensor && isSolidObstacle(a)) this.leftWallContacts++;
        if (a === this.rightSensor && isSolidObstacle(b)) this.rightWallContacts++;
        else if (b === this.rightSensor && isSolidObstacle(a)) this.rightWallContacts++;
      }
    });

    scene.matter.world.on('collisionend', (evt: Phaser.Physics.Matter.Events.CollisionEndEvent) => {
      for (const pair of evt.pairs) {
        const a = pair.bodyA;
        const b = pair.bodyB;
        if (a === this.groundSensor && isSolidObstacle(b)) this.groundContacts = Math.max(0, this.groundContacts - 1);
        else if (b === this.groundSensor && isSolidObstacle(a)) this.groundContacts = Math.max(0, this.groundContacts - 1);
        if (a === this.leftSensor && isSolidObstacle(b)) this.leftWallContacts = Math.max(0, this.leftWallContacts - 1);
        else if (b === this.leftSensor && isSolidObstacle(a)) this.leftWallContacts = Math.max(0, this.leftWallContacts - 1);
        if (a === this.rightSensor && isSolidObstacle(b)) this.rightWallContacts = Math.max(0, this.rightWallContacts - 1);
        else if (b === this.rightSensor && isSolidObstacle(a)) this.rightWallContacts = Math.max(0, this.rightWallContacts - 1);
      }
    });
  }

  isGrounded(): boolean {
    return this.groundContacts > 0;
  }

  isTouchingRightWall(): boolean {
    return this.rightWallContacts > 0;
  }

  isTouchingLeftWall(): boolean {
    return this.leftWallContacts > 0;
  }

  isDead(): boolean {
    return this.dead;
  }

  getFacing(): 1 | -1 {
    return this.facing;
  }

  getState(): HeroStateName {
    return this.state;
  }

  setSkin(skinId: string): void {
    this.skinId = skinId;
    if (this.heroId === 'crimson') ensureSkinHeroAssets(this.sprite.scene, skinId);
    this.playAnim(this.state, true);
  }

  triggerAttackAnim(durationMs = 280): void {
    this.attackAnimMs = durationMs;
  }

  triggerSpecialAnim(durationMs = 420): void {
    this.specialAnimMs = durationMs;
  }

  setPowerActive(active: boolean): void {
    this.powerAnimActive = active;
  }

  setSuperSaiyan(active: boolean): void {
    if (this.superSaiyan === active) return;
    this.superSaiyan = active;
    this.playAnim(this.state, true);
  }

  setShielded(active: boolean): void {
    this.shielded = active;
  }

  setSpeedMultiplier(mult: number): void {
    this.speedMult = mult;
  }

  setInvulnerableMs(ms: number): void {
    this.invulnTimerMs = Math.max(this.invulnTimerMs, ms);
  }

  getHandWorldPos(isShooting: boolean): { x: number; y: number } {
    const local = isShooting ? HERO_METRICS.shootHandLocal[2] : HERO_METRICS.swingHandLocal;
    const dx = (local[0] - HERO_METRICS.originX) * this.facing;
    const dy = local[1] - HERO_METRICS.originY;
    const rad = this.sprite.rotation;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return {
      x: this.sprite.x + dx * cos - dy * sin,
      y: this.sprite.y + dx * sin + dy * cos,
    };
  }

  update(
    dtMs: number,
    input: HeroInputState,
    isSwinging: boolean,
    isShooting: boolean,
    spawnVfx: (anim: string, x: number, y: number) => void,
    onHardLand: () => void,
  ): void {
    if (this.dead) {
      this.sprite.setRotation(0);
      return;
    }

    const dtFactor = dtMs / 16.67;
    if (this.invulnTimerMs > 0) {
      this.invulnTimerMs = Math.max(0, this.invulnTimerMs - dtMs);
      this.sprite.setAlpha(Math.floor(this.invulnTimerMs / 60) % 2 === 0 ? 0.45 : 1);
    } else {
      this.sprite.setAlpha(1);
    }

    if (this.hurtTimerMs > 0) {
      this.hurtTimerMs = Math.max(0, this.hurtTimerMs - dtMs);
    }
    if (this.landTimerMs > 0) {
      this.landTimerMs = Math.max(0, this.landTimerMs - dtMs);
    }
    if (this.attackAnimMs > 0) {
      this.attackAnimMs = Math.max(0, this.attackAnimMs - dtMs);
    }
    if (this.specialAnimMs > 0) {
      this.specialAnimMs = Math.max(0, this.specialAnimMs - dtMs);
    }

    const grounded = this.isGrounded();
    const onWallRight = !grounded && this.isTouchingRightWall();
    const onWallLeft = !grounded && this.isTouchingLeftWall();
    const onWall = onWallRight || onWallLeft;

    // Track coyote time & air jumps
    if (grounded) {
      if (this.coyoteMs === 0 && this.prevVy > 5.4) {
        this.landTimerMs = 190;
        spawnVfx('fx_land_dust', this.sprite.x, this.sprite.y + 15);
        AudioManager.playSfx('land', 0.45);
        if (this.prevVy > 8.2) onHardLand();
      }
      this.coyoteMs = 115;
      this.airJumpsLeft = 1;
    } else {
      this.coyoteMs = Math.max(0, this.coyoteMs - dtMs);
    }

    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveX !== 0 && !onWall) {
      this.facing = moveX > 0 ? 1 : -1;
    } else if (onWallRight) {
      this.facing = 1; // wall climb/slide sheets face right wall!
    } else if (onWallLeft) {
      this.facing = -1;
    }
    this.sprite.setFlipX(this.facing === -1);

    // Recharge energy gradually on ground / air recovery
    this.webEnergy = Math.min(
      this.maxEnergy,
      this.webEnergy + (grounded ? this.heroDef.energyRegen : this.heroDef.energyRegen * 0.35) * (dtMs / 1000),
    );

    // Horizontal movement (when not attached to rope)
    if (!isSwinging && this.hurtTimerMs <= 0) {
      const vx = this.body.velocity.x;
      const maxSpd = this.heroDef.maxSpeed * this.speedMult;
      if (moveX !== 0) {
        const accel = grounded ? this.heroDef.acceleration : PHYSICS.airAccel;
        const nextVx = vx + moveX * accel * 48 * dtFactor;
        const clamped = Phaser.Math.Clamp(nextVx, -maxSpd, maxSpd);
        this.sprite.setVelocityX(clamped);
      } else if (grounded) {
        this.sprite.setVelocityX(vx * Math.pow(0.72, dtFactor));
      } else {
        this.sprite.setVelocityX(vx * Math.pow(0.985, dtFactor));
      }
    }

    // Wall climbing / sliding
    let climbing = false;
    let sliding = false;
    if (onWall && !isSwinging && this.hurtTimerMs <= 0) {
      const pressingTowardWall = (onWallRight && input.right) || (onWallLeft && input.left);
      if (input.up) {
        climbing = true;
        this.sprite.setVelocityY(-PHYSICS.climbSpeed);
        this.airJumpsLeft = 1;
      } else if (pressingTowardWall || this.body.velocity.y > 0) {
        sliding = true;
        if (this.body.velocity.y > PHYSICS.slideMaxVy) {
          this.sprite.setVelocityY(PHYSICS.slideMaxVy);
        }
      }
    }

    // Jump / Double Jump / Wall Jump
    if (input.jumpJustPressed && this.hurtTimerMs <= 0) {
      if (this.coyoteMs > 0) {
        this.sprite.setVelocityY(PHYSICS.jumpVel);
        this.coyoteMs = 0;
        this.landTimerMs = 0;
        AudioManager.playSfx('jump', 0.55);
        triggerHaptic('light');
        spawnVfx('fx_land_dust', this.sprite.x, this.sprite.y + 15);
      } else if (onWall && !isSwinging) {
        const awayX = onWallRight ? -PHYSICS.wallJumpX : PHYSICS.wallJumpX;
        this.facing = awayX > 0 ? 1 : -1;
        this.sprite.setFlipX(this.facing === -1);
        this.sprite.setVelocity(awayX, PHYSICS.wallJumpY);
        this.airJumpsLeft = 1;
        AudioManager.playSfx('jump', 0.55);
        triggerHaptic('light');
      } else if (this.airJumpsLeft > 0 && !isSwinging) {
        this.airJumpsLeft--;
        this.sprite.setVelocityY(PHYSICS.doubleJumpVel);
        AudioManager.playSfx('jump', 0.5);
        spawnVfx('fx_wind', this.sprite.x, this.sprite.y + 8);
      }
    }

    // Running dust VFX
    if (grounded && Math.abs(this.body.velocity.x) > 2.6) {
      this.runDustTimerMs += dtMs;
      if (this.runDustTimerMs >= 165) {
        this.runDustTimerMs = 0;
        spawnVfx('fx_run_dust', this.sprite.x - this.facing * 10, this.sprite.y + 15);
      }
    } else {
      this.runDustTimerMs = 0;
    }

    // Choose state & smooth swing tilt
    let nextState: HeroStateName = 'idle';
    if (this.hurtTimerMs > 0) {
      nextState = 'hurt';
    } else if (this.specialAnimMs > 0) {
      nextState = 'special';
    } else if (this.attackAnimMs > 0) {
      nextState = 'attack';
    } else if (this.powerAnimActive) {
      nextState = 'power';
    } else if (isShooting) {
      nextState = 'shoot';
    } else if (isSwinging) {
      nextState = 'swing';
    } else if (climbing) {
      nextState = 'climb';
    } else if (sliding) {
      nextState = 'slide';
    } else if (!grounded) {
      nextState = this.body.velocity.y < 0.6 ? 'jump' : 'fall';
    } else if (this.landTimerMs > 0) {
      nextState = 'land';
    } else if (Math.abs(this.body.velocity.x) > 2.4) {
      nextState = 'run';
    } else if (Math.abs(this.body.velocity.x) > 0.45) {
      nextState = 'walk';
    }

    if (isSwinging) {
      const targetRot = Phaser.Math.Clamp(this.body.velocity.x * 0.045, -0.35, 0.35);
      this.sprite.setRotation(Phaser.Math.Linear(this.sprite.rotation, targetRot, 0.18));
    } else {
      this.sprite.setRotation(Phaser.Math.Linear(this.sprite.rotation, 0, 0.28));
    }

    this.playAnim(nextState);
    this.prevVy = this.body.velocity.y;
  }

  takeDamage(amount: number, knockX: number): boolean {
    if (this.dead || this.invulnTimerMs > 0) return false;
    if (this.shielded) {
      this.shielded = false;
      this.invulnTimerMs = 800;
      return false;
    }
    this.health = Math.max(0, this.health - amount);
    this.hurtTimerMs = 300;
    this.invulnTimerMs = 1150;
    this.sprite.setVelocity(knockX, -5.2);
    AudioManager.playSfx('hurt', 0.65);
    triggerHaptic('heavy');
    this.playAnim('hurt', true);
    if (this.health <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die(): void {
    if (this.dead) return;
    this.dead = true;
    this.sprite.setRotation(0);
    this.sprite.setVelocity(-this.facing * 2.5, -4.5);
    this.playAnim('death', true);
  }

  respawnAt(x: number, y: number): void {
    this.dead = false;
    this.health = this.maxHealth;
    this.hurtTimerMs = 0;
    this.invulnTimerMs = 1400;
    this.airJumpsLeft = 1;
    this.sprite.setRotation(0);
    this.sprite.setPosition(x, y);
    this.sprite.setVelocity(0, 0);
    this.playAnim('idle', true);
  }

  private playAnim(name: HeroStateName, force = false): void {
    if (!force && this.state === name) return;
    this.state = name;
    if (this.heroId === 'crimson') {
      const key = heroAnimKey(name, this.skinId);
      if (this.sprite.scene.anims.exists(key)) {
        this.sprite.play(key, !force);
      }
      return;
    }
    const mapped =
      name === 'walk'
        ? 'run'
        : name === 'climb' || name === 'slide' || name === 'swing' || name === 'shoot'
          ? 'power'
          : name === 'land'
            ? 'idle'
            : name === 'death'
              ? 'defeat'
              : name;
    const dir = this.heroId === 'goku' && this.superSaiyan ? 'goku_ssj' : this.heroId;
    const key = heroAnimName(dir, mapped);
    if (this.sprite.scene.anims.exists(key)) {
      this.sprite.play(key, !force);
    }
  }
}
