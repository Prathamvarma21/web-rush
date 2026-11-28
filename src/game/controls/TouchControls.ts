import Phaser from 'phaser';
import type { ControlMode } from '../config/gameConfig';
import { getSafeInsets } from '../config/viewport';
import type { HeroInputState } from '../entities/Hero';

interface TouchButton {
  sprite: Phaser.GameObjects.Image;
  action: 'left' | 'right' | 'up' | 'jump' | 'web';
  activePointers: Set<number>;
}

export class TouchControls {
  private readonly scene: Phaser.Scene;
  private readonly buttons: TouchButton[] = [];
  private readonly container: Phaser.GameObjects.Container;
  private controlMode: ControlMode;
  private oneTouchPointers = new Map<number, 'jump' | 'web'>();
  private enabled = true;

  private prevJump = false;
  private prevWeb = false;
  private pendingJump = false;
  private readonly onPauseCb: () => void;
  private onPointerDownCb?: (p: Phaser.Input.Pointer) => void;
  private onPointerSyncCb?: () => void;

  private keys!: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };

  constructor(scene: Phaser.Scene, mode: ControlMode, onPause: () => void) {
    this.scene = scene;
    this.controlMode = mode;
    this.onPauseCb = onPause;
    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(90);

    // Ensure multi-touch support (up to 4 simultaneous fingers)
    scene.input.addPointer(3);

    const kb = scene.input.keyboard;
    if (kb) {
      this.keys = {
        left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      };
      this.keys.esc.on('down', this.onPauseCb);
    }

    this.buildTouchLayout();
    this.bindPointerTracking();
  }

  private buildTouchLayout(): void {
    this.container.removeAll(true);
    this.buttons.length = 0;

    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    const safeBottom = getSafeInsets(this.scene).bottom;

    if (this.controlMode === 'onetouch') {
      const hint = this.scene.add
        .bitmapText(w / 2, h - 22 - safeBottom, 'font', 'TAP LEFT: JUMP  |  HOLD RIGHT: WEB SWING')
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setAlpha(0.75);
      const jumpBadge = this.scene.add.image(52, h - 64 - safeBottom, 'ctrl_btnJump').setScrollFactor(0).setAlpha(0.65);
      const webBadge = this.scene.add.image(w - 52, h - 64 - safeBottom, 'ctrl_btnWeb').setScrollFactor(0).setAlpha(0.72);
      this.container.add([hint, jumpBadge, webBadge]);
      return;
    }

    const addBtn = (x: number, y: number, texKey: string, action: TouchButton['action'], scale = 1.05) => {
      const sprite = this.scene.add
        .image(x, y, texKey)
        .setScale(scale)
        .setAlpha(0.74)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: false });
      const btn: TouchButton = { sprite, action, activePointers: new Set() };
      this.buttons.push(btn);
      this.container.add(sprite);
    };

    const yBottom = h - 52 - safeBottom;
    addBtn(42, yBottom, 'ctrl_btnLeft', 'left', 1.08);
    addBtn(104, yBottom, 'ctrl_btnRight', 'right', 1.08);
    addBtn(73, yBottom - 54, 'ctrl_btnUp', 'up', 0.96);

    addBtn(w - 106, yBottom, 'ctrl_btnJump', 'jump', 1.08);
    addBtn(w - 44, yBottom - 16, 'ctrl_btnWeb', 'web', 1.15);
  }

  refreshLayout(): void {
    this.buildTouchLayout();
  }

  private bindPointerTracking(): void {
    const syncButtons = () => {
      if (!this.enabled) return;
      const pointers = this.scene.input.manager.pointers;
      const w = this.scene.scale.width;
      const topGuard = 84 + getSafeInsets(this.scene).top;
      if (this.controlMode === 'onetouch') {
        this.oneTouchPointers.clear();
        for (const p of pointers) {
          if (!p.isDown) continue;
          if (p.y < topGuard) continue;
          if (p.x < w * 0.42) {
            this.oneTouchPointers.set(p.id, 'jump');
          } else {
            this.oneTouchPointers.set(p.id, 'web');
          }
        }
        return;
      }

      for (const btn of this.buttons) btn.activePointers.clear();
      for (const p of pointers) {
        if (!p.isDown) continue;
        for (const btn of this.buttons) {
          const halfW = btn.sprite.displayWidth * 0.68;
          const halfH = btn.sprite.displayHeight * 0.68;
          if (Math.abs(p.x - btn.sprite.x) <= halfW && Math.abs(p.y - btn.sprite.y) <= halfH) {
            btn.activePointers.add(p.id);
          }
        }
      }
      for (const btn of this.buttons) {
        btn.sprite.setAlpha(btn.activePointers.size > 0 ? 1.0 : 0.72);
      }
    };

    this.onPointerSyncCb = syncButtons;
    this.onPointerDownCb = (p: Phaser.Input.Pointer) => {
      syncButtons();
      const w = this.scene.scale.width;
      const topGuard = 84 + getSafeInsets(this.scene).top;
      if (this.enabled && this.controlMode === 'onetouch' && p.y >= topGuard && p.x < w * 0.42) {
        this.pendingJump = true;
      }
    };
    this.scene.input.on('pointerdown', this.onPointerDownCb);
    this.scene.input.on('pointermove', this.onPointerSyncCb);
    this.scene.input.on('pointerup', this.onPointerSyncCb);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.container.setVisible(enabled);
    if (!enabled) {
      this.oneTouchPointers.clear();
      this.pendingJump = false;
      this.prevJump = false;
      this.prevWeb = false;
      for (const btn of this.buttons) {
        btn.activePointers.clear();
        btn.sprite.setAlpha(0.72);
      }
    }
  }

  setMode(mode: ControlMode): void {
    if (this.controlMode === mode) return;
    this.controlMode = mode;
    this.buildTouchLayout();
  }

  poll(): HeroInputState {
    const isBtn = (action: TouchButton['action']) =>
      this.buttons.some((b) => b.action === action && b.activePointers.size > 0);

    const kbLeft = this.keys ? this.keys.left.isDown || this.keys.a.isDown : false;
    const kbRight = this.keys ? this.keys.right.isDown || this.keys.d.isDown : false;
    const kbUp = this.keys ? this.keys.up.isDown || this.keys.w.isDown : false;
    const kbJump = this.keys ? this.keys.space.isDown : false;
    const kbWeb = this.keys ? this.keys.e.isDown || this.keys.shift.isDown : false;

    let left = kbLeft || isBtn('left');
    let right = kbRight || isBtn('right');
    let up = kbUp || isBtn('up');
    let jumpNow = kbJump || isBtn('jump');
    let webPressed = kbWeb || isBtn('web');

    if (this.controlMode === 'onetouch') {
      // Auto-run forward unless user actively holds left on keyboard
      if (!left) right = true;
      for (const kind of this.oneTouchPointers.values()) {
        if (kind === 'jump') jumpNow = true;
        if (kind === 'web') webPressed = true;
      }
      if (this.pendingJump) {
        jumpNow = true;
        this.pendingJump = false;
      }
      if (webPressed) up = false;
    }

    const jumpJustPressed = jumpNow && !this.prevJump;
    const webJustPressed = webPressed && !this.prevWeb;
    const webJustReleased = !webPressed && this.prevWeb;

    this.prevJump = jumpNow;
    this.prevWeb = webPressed;

    return {
      left,
      right,
      up,
      jumpJustPressed,
      webPressed,
      webJustPressed,
      webJustReleased,
    };
  }

  destroy(): void {
    if (this.onPointerDownCb) this.scene.input?.off('pointerdown', this.onPointerDownCb);
    if (this.onPointerSyncCb) {
      this.scene.input?.off('pointermove', this.onPointerSyncCb);
      this.scene.input?.off('pointerup', this.onPointerSyncCb);
    }
    this.keys?.esc?.off('down', this.onPauseCb);
    this.container.destroy(true);
  }
}
