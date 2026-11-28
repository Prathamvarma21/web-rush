/**
 * PixelCanvas: a tiny software raster used to author every pixel-art asset in
 * the game procedurally (sprites, tiles, skylines, UI, icons, fonts).
 * Colours are 32-bit 0xRRGGBBAA numbers.
 */
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { encodePNG, decodePNG } from './png';

export type Color = number; // 0xRRGGBBAA
export const CLEAR: Color = 0x00000000;

export function hex(h: string, alpha = 255): Color {
  const s = h.replace('#', '');
  const v = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return ((v << 8) | (alpha & 0xff)) >>> 0;
}

export function rgba(r: number, g: number, b: number, a = 255): Color {
  return (((r & 0xff) << 24) | ((g & 0xff) << 16) | ((b & 0xff) << 8) | (a & 0xff)) >>> 0;
}

export function channels(c: Color): [number, number, number, number] {
  return [(c >>> 24) & 0xff, (c >>> 16) & 0xff, (c >>> 8) & 0xff, c & 0xff];
}

/** Linear blend between two colours (t = 0 -> a, t = 1 -> b). */
export function mix(a: Color, b: Color, t: number): Color {
  const ca = channels(a);
  const cb = channels(b);
  return rgba(
    Math.round(ca[0] + (cb[0] - ca[0]) * t),
    Math.round(ca[1] + (cb[1] - ca[1]) * t),
    Math.round(ca[2] + (cb[2] - ca[2]) * t),
    Math.round(ca[3] + (cb[3] - ca[3]) * t),
  );
}

export function shade(c: Color, amount: number): Color {
  // amount < 0 darkens towards a cool shadow, > 0 lightens towards warm light
  return amount < 0 ? mix(c, hex('#140c28', c & 0xff), -amount) : mix(c, hex('#fff6e0', c & 0xff), amount);
}

export function withAlpha(c: Color, a: number): Color {
  return ((c & 0xffffff00) | (a & 0xff)) >>> 0;
}

/** 4x4 Bayer matrix for ordered dithering (values 0..15). */
export const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function dither(x: number, y: number, t: number): boolean {
  return t * 16 > BAYER4[y & 3][x & 3] + 0.5;
}

/** Deterministic PRNG for reproducible art (mulberry32). */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class PixelCanvas {
  readonly w: number;
  readonly h: number;
  readonly data: Uint32Array; // one Color per pixel

  constructor(w: number, h: number, fill: Color = CLEAR) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
    if (fill !== CLEAR) this.data.fill(fill);
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x: number, y: number): Color {
    x |= 0;
    y |= 0;
    return this.inBounds(x, y) ? this.data[y * this.w + x] : CLEAR;
  }

  /** Set a pixel. Colours with partial alpha are composited over. */
  set(x: number, y: number, c: Color): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (!this.inBounds(x, y)) return;
    const a = c & 0xff;
    if (a === 255 || a === 0) {
      if (a === 255) this.data[y * this.w + x] = c >>> 0;
      return;
    }
    const dst = this.data[y * this.w + x];
    const da = dst & 0xff;
    if (da === 0) {
      this.data[y * this.w + x] = c >>> 0;
      return;
    }
    const t = a / 255;
    const blended = mix(dst, c, t);
    this.data[y * this.w + x] = withAlpha(blended, Math.max(da, a));
  }

  /** Overwrite a pixel (no compositing), including transparent. */
  put(x: number, y: number, c: Color): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (this.inBounds(x, y)) this.data[y * this.w + x] = c >>> 0;
  }

  isEmpty(x: number, y: number): boolean {
    return (this.get(x, y) & 0xff) === 0;
  }

  fill(c: Color): this {
    this.data.fill(c >>> 0);
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: Color): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }

  /** Outline-only rectangle. */
  frame(x: number, y: number, w: number, h: number, c: Color): this {
    for (let i = 0; i < w; i++) {
      this.set(x + i, y, c);
      this.set(x + i, y + h - 1, c);
    }
    for (let j = 0; j < h; j++) {
      this.set(x, y + j, c);
      this.set(x + w - 1, y + j, c);
    }
    return this;
  }

  hline(x0: number, x1: number, y: number, c: Color): this {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, c);
    return this;
  }

  vline(x: number, y0: number, y1: number, c: Color): this {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, c);
    return this;
  }

  /** Bresenham line, 1px. */
  line(x0: number, y0: number, x1: number, y1: number, c: Color): this {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
    return this;
  }

  /** Filled disc using pixel centres. */
  disc(cx: number, cy: number, r: number, c: Color): this {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) this.set(x, y, c);
      }
    }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: Color): this {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
    }
    return this;
  }

  /** Thick segment ("capsule") rasterised against pixel centres. */
  capsule(x0: number, y0: number, x1: number, y1: number, r: number, c: Color): this {
    const minX = Math.floor(Math.min(x0, x1) - r - 1);
    const maxX = Math.ceil(Math.max(x0, x1) + r + 1);
    const minY = Math.floor(Math.min(y0, y1) - r - 1);
    const maxY = Math.ceil(Math.max(y0, y1) + r + 1);
    const vx = x1 - x0;
    const vy = y1 - y0;
    const len2 = vx * vx + vy * vy || 1e-6;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5 - x0;
        const py = y + 0.5 - y0;
        const t = Math.max(0, Math.min(1, (px * vx + py * vy) / len2));
        const dx = px - vx * t;
        const dy = py - vy * t;
        if (dx * dx + dy * dy <= r * r) this.set(x, y, c);
      }
    }
    return this;
  }

  /** Fill an arbitrary polygon (even-odd, pixel centres). */
  polygon(points: Array<[number, number]>, c: Color): this {
    const ys = points.map((p) => p[1]);
    const minY = Math.floor(Math.min(...ys));
    const maxY = Math.ceil(Math.max(...ys));
    for (let y = minY; y <= maxY; y++) {
      const cy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) {
          xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) this.set(x, y, c);
      }
    }
    return this;
  }

  /** Draw another canvas into this one. */
  blit(src: PixelCanvas, dx: number, dy: number, opts: { flipX?: boolean; flipY?: boolean; replace?: boolean } = {}): this {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const sx = opts.flipX ? src.w - 1 - x : x;
        const sy = opts.flipY ? src.h - 1 - y : y;
        const c = src.data[sy * src.w + sx];
        if (opts.replace) this.put(dx + x, dy + y, c);
        else if ((c & 0xff) !== 0) this.set(dx + x, dy + y, c);
      }
    }
    return this;
  }

  /** Copy a region out into a new canvas. */
  crop(x: number, y: number, w: number, h: number): PixelCanvas {
    const out = new PixelCanvas(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.put(i, j, this.get(x + i, y + j));
    return out;
  }

  /** Add a 1px outline of colour c around every opaque region. */
  outline(c: Color, diagonal = false): this {
    const src = this.data.slice();
    const opaque = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && (src[y * this.w + x] & 0xff) > 0;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (opaque(x, y)) continue;
        let n = opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1);
        if (!n && diagonal) n = opaque(x - 1, y - 1) || opaque(x + 1, y - 1) || opaque(x - 1, y + 1) || opaque(x + 1, y + 1);
        if (n) this.data[y * this.w + x] = c >>> 0;
      }
    }
    return this;
  }

  /** Replace colours via a lookup map (palette swap). */
  remap(map: Map<Color, Color>): this {
    for (let i = 0; i < this.data.length; i++) {
      const m = map.get(this.data[i]);
      if (m !== undefined) this.data[i] = m;
    }
    return this;
  }

  /** Nearest-neighbour upscale. */
  scale(k: number): PixelCanvas {
    const out = new PixelCanvas(this.w * k, this.h * k);
    for (let y = 0; y < out.h; y++) {
      for (let x = 0; x < out.w; x++) out.data[y * out.w + x] = this.data[Math.floor(y / k) * this.w + Math.floor(x / k)];
    }
    return out;
  }

  /** Nearest-neighbour resample to an arbitrary size. */
  resize(w: number, h: number): PixelCanvas {
    const out = new PixelCanvas(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        out.data[y * w + x] = this.data[Math.floor((y * this.h) / h) * this.w + Math.floor((x * this.w) / w)];
      }
    }
    return out;
  }

  clone(): PixelCanvas {
    const c = new PixelCanvas(this.w, this.h);
    c.data.set(this.data);
    return c;
  }

  toRGBA(): Uint8Array {
    const out = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < this.data.length; i++) {
      const c = this.data[i];
      out[i * 4] = (c >>> 24) & 0xff;
      out[i * 4 + 1] = (c >>> 16) & 0xff;
      out[i * 4 + 2] = (c >>> 8) & 0xff;
      out[i * 4 + 3] = c & 0xff;
    }
    return out;
  }

  toPNG(): Buffer {
    return encodePNG(this.w, this.h, this.toRGBA());
  }

  save(path: string): void {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, this.toPNG());
  }

  static load(path: string): PixelCanvas {
    const { width, height, rgba } = decodePNG(readFileSync(path));
    const pc = new PixelCanvas(width, height);
    for (let i = 0; i < width * height; i++) {
      pc.data[i] =
        (((rgba[i * 4] & 0xff) << 24) |
          ((rgba[i * 4 + 1] & 0xff) << 16) |
          ((rgba[i * 4 + 2] & 0xff) << 8) |
          (rgba[i * 4 + 3] & 0xff)) >>>
        0;
    }
    return pc;
  }
}

/** Parse an ASCII pixel map using a char->colour palette ('.' / ' ' = clear). */
export function fromAscii(rows: string[], palette: Record<string, Color>): PixelCanvas {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const pc = new PixelCanvas(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === '.' || ch === ' ') continue;
      const c = palette[ch];
      if (c === undefined) throw new Error(`fromAscii: no colour for '${ch}'`);
      pc.put(x, y, c);
    }
  }
  return pc;
}

/** Pack equally sized frames into a sheet (row-major). */
export function packSheet(frames: PixelCanvas[], cols: number): PixelCanvas {
  const fw = frames[0].w;
  const fh = frames[0].h;
  const rows = Math.ceil(frames.length / cols);
  const sheet = new PixelCanvas(fw * cols, fh * rows);
  frames.forEach((f, i) => sheet.blit(f, (i % cols) * fw, Math.floor(i / cols) * fh, { replace: true }));
  return sheet;
}
