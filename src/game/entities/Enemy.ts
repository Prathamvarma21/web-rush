import Phaser from 'phaser';

export type EnemyKind = 'robot' | 'drone' | 'winged';

export interface EnemyInstance {
  id: number;
  kind: EnemyKind;
  sprite: Phaser.GameObjects.Sprite;
  originX: number;
  originY: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
  phase: number;
  hitRadius: number;
  destroyed: boolean;
}

export class EnemyManager {
  private readonly scene: Phaser.Scene;
  private readonly list: EnemyInstance[] = [];
  private nextId = 1;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  spawnRobot(x: number, roofY: number, minX: number, maxX: number, speed = 52): EnemyInstance {
    const sprite = this.scene.add.sprite(x, roofY, 'enemy_robot', 0).setOrigin(0.5, 56 / 64).setDepth(15);
    sprite.play('enemy_robot_walk');
    const inst: EnemyInstance = {
      id: this.nextId++,
      kind: 'robot',
      sprite,
      originX: x,
      originY: roofY,
      minX,
      maxX,
      speed,
      dir: -1, // robot sprite faces left natively
      phase: 0,
      hitRadius: 15,
      destroyed: false,
    };
    this.list.push(inst);
    return inst;
  }

  spawnDrone(x: number, y: number, spanX = 80, speed = 64): EnemyInstance {
    const sprite = this.scene.add.sprite(x, y, 'enemy_drone', 0).setOrigin(0.5, 0.5).setDepth(16);
    sprite.play('enemy_drone_fly');
    const inst: EnemyInstance = {
      id: this.nextId++,
      kind: 'drone',
      sprite,
      originX: x,
      originY: y,
      minX: x - spanX,
      maxX: x + spanX,
      speed,
      dir: 1,
      phase: Math.random() * Math.PI * 2,
      hitRadius: 14,
      destroyed: false,
    };
    this.list.push(inst);
    return inst;
  }

  spawnWinged(x: number, y: number, spanX = 110, speed = 84): EnemyInstance {
    const sprite = this.scene.add.sprite(x, y, 'enemy_winged', 0).setOrigin(0.5, 0.5).setDepth(16);
    sprite.play('enemy_winged_flap');
    const inst: EnemyInstance = {
      id: this.nextId++,
      kind: 'winged',
      sprite,
      originX: x,
      originY: y,
      minX: x - spanX,
      maxX: x + spanX,
      speed,
      dir: -1,
      phase: Math.random() * Math.PI * 2,
      hitRadius: 14,
      destroyed: false,
    };
    this.list.push(inst);
    return inst;
  }

  update(dtMs: number, timeSec: number, heroX: number, heroY: number, onHitHero: (enemy: EnemyInstance) => void): void {
    const dt = dtMs / 1000;
    for (const e of this.list) {
      if (e.destroyed) continue;
      e.sprite.x += e.dir * e.speed * dt;
      if (e.sprite.x <= e.minX) {
        e.sprite.x = e.minX;
        e.dir = 1;
      } else if (e.sprite.x >= e.maxX) {
        e.sprite.x = e.maxX;
        e.dir = -1;
      }

      if (e.kind === 'robot') {
        // Robot natively faces left; flip horizontally when moving right
        e.sprite.setFlipX(e.dir === 1);
      } else if (e.kind === 'drone') {
        e.sprite.y = e.originY + Math.sin(timeSec * 3.2 + e.phase) * 14;
      } else {
        e.sprite.setFlipX(e.dir === 1);
        e.sprite.y = e.originY + Math.sin(timeSec * 4.4 + e.phase) * 24;
      }

      const dx = heroX - e.sprite.x;
      const dy = heroY - (e.kind === 'robot' ? e.sprite.y - 18 : e.sprite.y);
      if (dx * dx + dy * dy <= (e.hitRadius + 10) * (e.hitRadius + 10)) {
        onHitHero(e);
      }
    }
  }

  hitAt(x: number, y: number, radius: number): { x: number; y: number } | null {
    for (const e of this.list) {
      if (e.destroyed) continue;
      const ey = e.kind === 'robot' ? e.sprite.y - 18 : e.sprite.y;
      const r = e.hitRadius + radius;
      const dx = x - e.sprite.x;
      const dy = y - ey;
      if (dx * dx + dy * dy <= r * r) {
        e.destroyed = true;
        e.sprite.setVisible(false);
        return { x: e.sprite.x, y: ey };
      }
    }
    return null;
  }

  pruneBefore(minX: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      if (this.list[i].maxX < minX) {
        this.list[i].sprite.destroy();
        this.list.splice(i, 1);
      }
    }
  }

  clearAll(): void {
    for (const e of this.list) e.sprite.destroy();
    this.list.length = 0;
  }
}
