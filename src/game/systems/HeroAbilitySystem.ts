import Phaser from 'phaser';
import type { Hero } from '../entities/Hero';
import type { WebSwinger } from '../physics/WebSwinger';
import type { WebAnchor } from '../physics/webAnchorMath';
import { AudioManager } from './AudioManager';
import { triggerHaptic } from '../../platform/capacitorBridge';

export interface ActiveHitbox {
  x: number;
  y: number;
  radius: number;
  damage: number;
  kind: 'melee' | 'projectile';
  consume: () => void;
}

interface PooledProj {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  damage: number;
  lifeMs: number;
  active: boolean;
}

interface PooledTrail {
  sprite: Phaser.GameObjects.Image;
  lifeMs: number;
  maxLifeMs: number;
  active: boolean;
}

export class HeroAbilitySystem {
  private readonly projPool: PooledProj[] = [];
  private readonly trailPool: PooledTrail[] = [];
  private readonly shieldBubble: Phaser.GameObjects.Image;

  private specialCooldownMs = 0;
  private attackCooldownMs = 0;
  private dashCooldownMs = 0;
  private dashActiveMs = 0;
  private comboStage = 0;
  private buffTimerMs = 0;
  private trailTimerMs = 0;
  private meleeHitbox: { x: number; y: number; radius: number; damage: number; ttlMs: number } | null = null;

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < 14; i++) {
      const sprite = scene.add.image(-300, -300, 'fx_ki_blast').setDepth(22).setVisible(false);
      this.projPool.push({ sprite, vx: 0, vy: 0, damage: 25, lifeMs: 0, active: false });
    }
    for (let i = 0; i < 12; i++) {
      const sprite = scene.add.image(-300, -300, 'fx_shockwave').setDepth(19).setVisible(false);
      this.trailPool.push({ sprite, lifeMs: 0, maxLifeMs: 280, active: false });
    }
    this.shieldBubble = scene.add.image(-300, -300, 'fx_shield_bubble', 0).setDepth(23).setVisible(false);
  }

  getSpecialCooldownPct(hero: Hero): number {
    if (this.specialCooldownMs <= 0) return 0;
    return Math.min(1, this.specialCooldownMs / Math.max(1, hero.heroDef.specialCooldownMs));
  }

  update(
    dtMs: number,
    hero: Hero,
    webSwinger: WebSwinger,
    anchors: readonly WebAnchor[],
    input: {
      left: boolean;
      right: boolean;
      up: boolean;
      webPressed: boolean;
      webJustPressed: boolean;
      webJustReleased: boolean;
      attackJustPressed?: boolean;
      specialJustPressed?: boolean;
    },
  ): void {
    const dt = dtMs / 1000;
    this.specialCooldownMs = Math.max(0, this.specialCooldownMs - dtMs);
    this.attackCooldownMs = Math.max(0, this.attackCooldownMs - dtMs);
    this.dashCooldownMs = Math.max(0, this.dashCooldownMs - dtMs);
    this.dashActiveMs = Math.max(0, this.dashActiveMs - dtMs);

    if (this.buffTimerMs > 0) {
      this.buffTimerMs = Math.max(0, this.buffTimerMs - dtMs);
      if (this.buffTimerMs === 0) {
        hero.setSuperSaiyan(false);
        hero.setSpeedMultiplier(1);
        hero.setShielded(false);
      }
    }

    if (this.meleeHitbox) {
      this.meleeHitbox.ttlMs -= dtMs;
      if (this.meleeHitbox.ttlMs <= 0) this.meleeHitbox = null;
    }

    const def = hero.heroDef;
    const facing = hero.getFacing();
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;

    // 1. Contextual Movement Ability
    const mType = def.movementType;
    if (mType === 'web_swing' || mType === 'elastic_swing') {
      webSwinger.setRopeStyle(mType === 'elastic_swing' ? 'elastic' : 'web');
      if (input.webJustPressed && !hero.isDead() && hero.webEnergy >= 8) {
        const attached = webSwinger.tryAttach(hero.body, facing, anchors);
        if (attached) {
          hero.webEnergy = Math.max(0, hero.webEnergy - 8);
          AudioManager.playSfx('shoot', 0.5);
          triggerHaptic('light');
        }
      }
      if (input.webJustReleased && webSwinger.isAttached()) {
        webSwinger.detach(hero.body, true);
        AudioManager.playSfx('release', 0.4);
      }
    } else if (mType === 'cursed_dash' || mType === 'lightning_dash' || mType === 'chakra_dash') {
      if (input.webJustPressed && !hero.isDead() && this.dashCooldownMs <= 0 && hero.webEnergy >= 18) {
        hero.webEnergy -= 18;
        this.dashCooldownMs = mType === 'lightning_dash' ? 420 : 520;
        this.dashActiveMs = 220;
        const speed = mType === 'lightning_dash' ? 12.5 : 10.5;
        hero.sprite.setVelocity(facing * speed, input.up ? -4.5 : -1.2);
        hero.triggerSpecialAnim(220);
        AudioManager.playSfx(def.sfx.ability, 0.55);
        triggerHaptic('light');
        this.spawnTrail(hx, hy, mType === 'lightning_dash' ? 'fx_lightning_bolt' : 'fx_cursed_flash', def.particleColor);
      }
      hero.setPowerActive(this.dashActiveMs > 0);
    } else if (mType === 'ki_flight' || mType === 'jet_flight' || mType === 'super_flight' || mType === 'sky_sail') {
      const flying = input.webPressed && !hero.isDead() && hero.webEnergy > 2;
      hero.setPowerActive(flying);
      if (flying) {
        hero.webEnergy = Math.max(0, hero.webEnergy - 22 * dt);
        const lift = mType === 'sky_sail' ? -3.4 : -4.2;
        const fwd = (input.right ? 1 : input.left ? -1 : 0) * (def.maxSpeed * 1.15);
        hero.sprite.setVelocity(
          fwd !== 0 ? fwd : hero.body.velocity.x * 0.96,
          input.up ? lift - 1.8 : Math.min(hero.body.velocity.y, lift * 0.45),
        );
        this.trailTimerMs += dtMs;
        if (this.trailTimerMs >= 85) {
          this.trailTimerMs = 0;
          this.spawnTrail(hx - facing * 12, hy + 10, 'fx_ki_blast', def.particleColor);
        }
      }
    } else if (mType === 'super_jump') {
      if (input.webJustPressed && !hero.isDead() && this.dashCooldownMs <= 0 && hero.webEnergy >= 20) {
        hero.webEnergy -= 20;
        this.dashCooldownMs = 650;
        hero.sprite.setVelocity(facing * 7.8, -13.2);
        hero.setPowerActive(true);
        AudioManager.playSfx('jump', 0.65);
        triggerHaptic('medium');
        this.spawnTrail(hx, hy + 12, 'fx_shockwave', def.particleColor);
      } else {
        hero.setPowerActive(false);
      }
    }

    // 2. Primary Attack (disabled for Crimson Rush to preserve classic 1st hero gameplay)
    if (hero.heroId !== 'crimson' && input.attackJustPressed && !hero.isDead() && this.attackCooldownMs <= 0) {
      this.attackCooldownMs = 340;
      hero.triggerAttackAnim(260);
      AudioManager.playSfx(def.sfx.attack, 0.55);
      triggerHaptic('light');
      this.performPrimaryAttack(hero);
    }

    // 3. Special Ability (disabled for Crimson Rush to preserve classic 1st hero gameplay)
    if (hero.heroId !== 'crimson' && input.specialJustPressed && !hero.isDead() && this.specialCooldownMs <= 0) {
      this.specialCooldownMs = def.specialCooldownMs;
      hero.triggerSpecialAnim(420);
      AudioManager.playSfx(def.sfx.special, 0.65);
      triggerHaptic('medium');
      this.performSpecial(hero);
    }

    // Update pooled projectiles
    for (const p of this.projPool) {
      if (!p.active) continue;
      p.lifeMs -= dtMs;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      if (p.lifeMs <= 0) {
        p.active = false;
        p.sprite.setVisible(false);
      }
    }

    // Update pooled trails
    for (const tr of this.trailPool) {
      if (!tr.active) continue;
      tr.lifeMs -= dtMs;
      tr.sprite.setAlpha(Math.max(0, tr.lifeMs / tr.maxLifeMs) * 0.75);
      if (tr.lifeMs <= 0) {
        tr.active = false;
        tr.sprite.setVisible(false);
      }
    }

    // Update Wind Shield / Invulnerability visual bubble
    if (this.buffTimerMs > 0 && (hero.heroId === 'merry' || hero.heroId === 'superman')) {
      this.shieldBubble.setPosition(hx, hy).setVisible(true).setAlpha(0.55);
    } else {
      this.shieldBubble.setVisible(false);
    }
  }

  private performPrimaryAttack(hero: Hero): void {
    const facing = hero.getFacing();
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;
    const dmg = hero.heroDef.attackDamage * (this.buffTimerMs > 0 ? 1.4 : 1);

    switch (hero.heroId) {
      case 'merry':
        this.spawnProjectile(hx + facing * 22, hy - 4, facing * 420, 0, 'fx_cannonball', dmg, 1300);
        break;
      case 'naruto':
        this.spawnProjectile(hx + facing * 20, hy - 4, facing * 450, 0, 'fx_rasengan', dmg, 1200);
        break;
      case 'goku':
        this.spawnProjectile(hx + facing * 20, hy - 4, facing * 480, 0, 'fx_ki_blast', dmg, 1200);
        break;
      case 'ironman':
        this.spawnProjectile(hx + facing * 20, hy - 4, facing * 520, 0, 'fx_repulsor', dmg, 1100);
        break;
      case 'superman':
        this.spawnProjectile(hx + facing * 26, hy - 10, facing * 580, 0, 'fx_heat_vision', dmg, 900);
        break;
      case 'luffy':
        this.spawnProjectile(hx + facing * 24, hy - 4, facing * 460, 0, 'fx_luffy_arm', dmg, 450);
        this.meleeHitbox = { x: hx + facing * 34, y: hy - 4, radius: 38, damage: dmg, ttlMs: 180 };
        break;
      case 'yuji':
        this.comboStage = (this.comboStage + 1) % 3;
        this.meleeHitbox = { x: hx + facing * 28, y: hy - 4, radius: 36, damage: dmg * (this.comboStage === 2 ? 1.35 : 1), ttlMs: 180 };
        this.spawnTrail(hx + facing * 26, hy - 4, 'fx_cursed_flash', 0xff2e4c);
        break;
      case 'zenitsu':
        this.spawnProjectile(hx + facing * 24, hy - 4, facing * 560, 0, 'fx_lightning_bolt', dmg, 420);
        this.meleeHitbox = { x: hx + facing * 34, y: hy - 4, radius: 40, damage: dmg, ttlMs: 160 };
        break;
      case 'hulk':
        this.meleeHitbox = { x: hx, y: hy + 8, radius: 56, damage: dmg, ttlMs: 220 };
        this.spawnTrail(hx, hy + 10, 'fx_shockwave', 0x52e05c);
        break;
      default:
        // Crimson Rush Web Strike
        this.spawnProjectile(hx + facing * 20, hy - 4, facing * 480, 0, 'fx_repulsor', dmg, 900);
        this.meleeHitbox = { x: hx + facing * 26, y: hy - 4, radius: 32, damage: dmg, ttlMs: 160 };
        break;
    }
  }

  private performSpecial(hero: Hero): void {
    const facing = hero.getFacing();
    const hx = hero.sprite.x;
    const hy = hero.sprite.y;
    const dmg = hero.heroDef.attackDamage * 1.8;

    switch (hero.heroId) {
      case 'crimson':
        hero.webEnergy = hero.maxEnergy;
        hero.setSpeedMultiplier(1.35);
        this.buffTimerMs = 4000;
        break;
      case 'luffy':
        hero.sprite.setVelocity(facing * 7.5, -11.5);
        this.meleeHitbox = { x: hx, y: hy, radius: 64, damage: dmg, ttlMs: 260 };
        this.spawnTrail(hx, hy, 'fx_shockwave', 0xffffff);
        break;
      case 'yuji':
        this.meleeHitbox = { x: hx + facing * 32, y: hy, radius: 74, damage: dmg * 1.3, ttlMs: 280 };
        this.spawnTrail(hx + facing * 24, hy, 'fx_cursed_flash', 0xff2e4c);
        break;
      case 'merry':
        hero.setShielded(true);
        this.buffTimerMs = 5500;
        break;
      case 'zenitsu':
        hero.sprite.setVelocity(facing * 14, -2);
        this.spawnProjectile(hx + facing * 24, hy - 4, facing * 640, 0, 'fx_lightning_bolt', dmg, 700);
        break;
      case 'naruto':
        hero.setSpeedMultiplier(1.25);
        this.buffTimerMs = 4500;
        this.spawnTrail(hx - 24, hy, 'fx_shield_bubble', 0xff781e);
        this.spawnTrail(hx + 24, hy, 'fx_shield_bubble', 0xff781e);
        this.spawnProjectile(hx + facing * 24, hy - 4, facing * 520, 0, 'fx_rasengan', dmg, 1300);
        break;
      case 'goku':
        hero.setSuperSaiyan(true);
        hero.setSpeedMultiplier(1.3);
        this.buffTimerMs = 6000;
        this.spawnProjectile(hx + facing * 28, hy - 4, facing * 620, 0, 'fx_kamehameha', dmg, 1100);
        break;
      case 'ironman':
        this.spawnProjectile(hx + facing * 28, hy - 4, facing * 640, 0, 'fx_unibeam', dmg, 1100);
        break;
      case 'hulk':
        hero.setSpeedMultiplier(1.35);
        this.buffTimerMs = 6000;
        this.meleeHitbox = { x: hx, y: hy + 8, radius: 88, damage: dmg * 1.3, ttlMs: 300 };
        this.spawnTrail(hx, hy + 8, 'fx_shockwave', 0x52e05c);
        break;
      case 'superman':
        hero.setInvulnerableMs(4500);
        hero.setSpeedMultiplier(1.4);
        this.buffTimerMs = 4500;
        hero.sprite.setVelocity(facing * 13.5, -2.5);
        this.spawnProjectile(hx + facing * 28, hy - 8, facing * 660, 0, 'fx_heat_vision', dmg, 1000);
        break;
    }
  }

  getActiveHitboxes(): ActiveHitbox[] {
    const hits: ActiveHitbox[] = [];
    if (this.meleeHitbox) {
      const m = this.meleeHitbox;
      hits.push({
        x: m.x,
        y: m.y,
        radius: m.radius,
        damage: m.damage,
        kind: 'melee',
        consume: () => {
          this.meleeHitbox = null;
        },
      });
    }
    for (const p of this.projPool) {
      if (!p.active) continue;
      hits.push({
        x: p.sprite.x,
        y: p.sprite.y,
        radius: 24,
        damage: p.damage,
        kind: 'projectile',
        consume: () => {
          p.active = false;
          p.sprite.setVisible(false);
        },
      });
    }
    return hits;
  }

  private spawnProjectile(x: number, y: number, vx: number, vy: number, texKey: string, damage: number, lifeMs: number): void {
    const slot = this.projPool.find((p) => !p.active) ?? this.projPool[0];
    slot.active = true;
    slot.vx = vx;
    slot.vy = vy;
    slot.damage = damage;
    slot.lifeMs = lifeMs;
    slot.sprite.setTexture(texKey).setPosition(x, y).setVisible(true).setFlipX(vx < 0);
  }

  private spawnTrail(x: number, y: number, texKey: string, tint: number): void {
    const slot = this.trailPool.find((t) => !t.active) ?? this.trailPool[0];
    slot.active = true;
    slot.maxLifeMs = 280;
    slot.lifeMs = 280;
    slot.sprite.setTexture(texKey, 0).setPosition(x, y).setTint(tint).setAlpha(0.8).setVisible(true);
  }

  destroy(): void {
    for (const p of this.projPool) p.sprite.destroy();
    for (const t of this.trailPool) t.sprite.destroy();
    this.shieldBubble.destroy();
  }
}
