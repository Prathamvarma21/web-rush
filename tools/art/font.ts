/**
 * Original 5x7 pixel font, exported as BMFont (XML) bitmap fonts for Phaser:
 *  - "font":     white glyphs + dark outline (tintable, used everywhere)
 *  - "font_big": 2x glyphs with a two-tone arcade fill, outline and shadow
 */
import { PixelCanvas, hex, Color } from '../lib/pixel';

const G: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
  ',': ['..', '..', '..', '..', '..', '.#', '#.'],
  '!': ['#', '#', '#', '#', '#', '.', '#'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  ':': ['.', '.', '#', '.', '.', '#', '.'],
  ';': ['..', '..', '.#', '..', '..', '.#', '#.'],
  '-': ['...', '...', '...', '###', '...', '...', '...'],
  '+': ['...', '...', '.#.', '###', '.#.', '...', '...'],
  '/': ['..#', '..#', '.#.', '.#.', '.#.', '#..', '#..'],
  "'": ['#', '#', '.', '.', '.', '.', '.'],
  '"': ['#.#', '#.#', '...', '...', '...', '...', '...'],
  '(': ['.#', '#.', '#.', '#.', '#.', '#.', '.#'],
  ')': ['#.', '.#', '.#', '.#', '.#', '.#', '#.'],
  '[': ['##', '#.', '#.', '#.', '#.', '#.', '##'],
  ']': ['##', '.#', '.#', '.#', '.#', '.#', '##'],
  '%': ['##...', '##..#', '...#.', '..#..', '.#...', '#..##', '...##'],
  '*': ['.....', '..#..', '#####', '.###.', '.#.#.', '.....', '.....'],
  '<': ['...', '..#', '.#.', '#..', '.#.', '..#', '...'],
  '>': ['...', '#..', '.#.', '..#', '.#.', '#..', '...'],
  '=': ['...', '...', '###', '...', '###', '...', '...'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  '×': ['...', '...', '#.#', '.#.', '#.#', '...', '...'], // ×
  '▶': ['#....', '##...', '###..', '####.', '###..', '##...', '#....'], // ▶
  '◀': ['....#', '...##', '..###', '.####', '..###', '...##', '....#'], // ◀
  '▲': ['.....', '.....', '..#..', '.###.', '#####', '.....', '.....'], // ▲
  '▼': ['.....', '.....', '#####', '.###.', '..#..', '.....', '.....'], // ▼
  '♥': ['.....', '.#.#.', '#####', '#####', '.###.', '..#..', '.....'], // ♥
  '★': ['..#..', '..#..', '#####', '.###.', '.#.#.', '#...#', '.....'], // ★
};

export const FONT_CHARS = Object.keys(G);

interface GlyphImage {
  ch: string;
  img: PixelCanvas;
  advance: number;
}

function glyphMask(ch: string): boolean[][] {
  return G[ch].map((row) => row.split('').map((c) => c === '#'));
}

function buildGlyphs(scale: number, paint: (mask: boolean[][], s: number) => PixelCanvas, pad: number): GlyphImage[] {
  const out: GlyphImage[] = [];
  for (const ch of FONT_CHARS) {
    const mask = glyphMask(ch);
    const img = paint(mask, scale);
    const w = mask[0].length * scale;
    out.push({ ch, img, advance: w + pad });
  }
  return out;
}

function packFont(glyphs: GlyphImage[], name: string, lineHeight: number, base: number, spaceAdvance: number) {
  const atlasW = 256;
  let x = 0;
  let y = 0;
  let rowH = 0;
  const placed: Array<{ g: GlyphImage; x: number; y: number }> = [];
  for (const g of glyphs) {
    if (x + g.img.w > atlasW) {
      x = 0;
      y += rowH + 1;
      rowH = 0;
    }
    placed.push({ g, x, y });
    x += g.img.w + 1;
    rowH = Math.max(rowH, g.img.h);
  }
  let atlasH = 16;
  while (atlasH < y + rowH) atlasH *= 2;
  const atlas = new PixelCanvas(atlasW, atlasH);
  for (const p of placed) atlas.blit(p.g.img, p.x, p.y);
  const chars = placed.map(
    (p) =>
      `    <char id="${p.g.ch.codePointAt(0)}" x="${p.x}" y="${p.y}" width="${p.g.img.w}" height="${p.g.img.h}" xoffset="0" yoffset="0" xadvance="${p.g.advance}" page="0" chnl="15" />`,
  );
  chars.push(
    `    <char id="32" x="0" y="0" width="0" height="0" xoffset="0" yoffset="0" xadvance="${spaceAdvance}" page="0" chnl="15" />`,
  );
  const xml = `<?xml version="1.0"?>
<font>
  <info face="${name}" size="${lineHeight}" bold="0" italic="0" charset="" unicode="1" stretchH="100" smooth="0" aa="0" padding="0,0,0,0" spacing="1,1" />
  <common lineHeight="${lineHeight}" base="${base}" scaleW="${atlasW}" scaleH="${atlasH}" pages="1" packed="0" />
  <pages>
    <page id="0" file="${name}.png" />
  </pages>
  <chars count="${chars.length}">
${chars.join('\n')}
  </chars>
</font>
`;
  return { atlas, xml };
}

/** Small outlined font: glyph cells are (w+2) x 9. */
export function buildSmallFont(outline: Color = hex('#1b1030')) {
  const glyphs = buildGlyphs(
    1,
    (mask) => {
      const h = mask.length;
      const w = mask[0].length;
      const pc = new PixelCanvas(w + 2, h + 2);
      mask.forEach((row, y) => row.forEach((on, x) => on && pc.put(x + 1, y + 1, hex('#ffffff'))));
      pc.outline(outline, true);
      return pc;
    },
    1,
  );
  return packFont(glyphs, 'font', 10, 8, 4);
}

/** Big two-tone arcade font (2x glyphs, outline + drop shadow). */
export function buildBigFont() {
  const top = hex('#fff27a');
  const mid = hex('#ffc93c');
  const bottom = hex('#ff8a1e');
  const outline = hex('#1b1030');
  const glyphs = buildGlyphs(
    2,
    (mask, s) => {
      const h = mask.length * s;
      const w = mask[0].length * s;
      const pc = new PixelCanvas(w + 2, h + 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!mask[Math.floor(y / s)][Math.floor(x / s)]) continue;
          const col = y < 4 ? top : y < 9 ? mid : bottom;
          pc.put(x + 1, y + 1, col);
        }
      }
      pc.outline(outline, true);
      // drop shadow (2px down) behind the outline
      const shadow = new PixelCanvas(pc.w, pc.h);
      for (let y = pc.h - 1; y >= 0; y--) {
        for (let x = 0; x < pc.w; x++) {
          if ((pc.get(x, y) & 0xff) > 0) {
            shadow.put(x, y + 1, outline);
            shadow.put(x, y + 2, outline);
          }
        }
      }
      shadow.blit(pc, 0, 0);
      return shadow;
    },
    1,
  );
  return packFont(glyphs, 'font_big', 19, 15, 7);
}

/** Render a string with the 5x7 glyph masks into a canvas (used for logos, icons). */
export function renderText(
  text: string,
  scale: number,
  fill: (x: number, y: number, h: number) => Color,
  spacing = 1,
): PixelCanvas {
  const chars = text.toUpperCase().split('');
  const widths = chars.map((ch) => (ch === ' ' ? 3 : (G[ch]?.[0].length ?? 3)));
  const totalW = widths.reduce((a, b) => a + b + spacing, -spacing) * scale;
  const h = 7 * scale;
  const pc = new PixelCanvas(Math.max(1, totalW), h);
  let cx = 0;
  chars.forEach((ch, i) => {
    const g = G[ch];
    if (g) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < widths[i] * scale; x++) {
          if (g[Math.floor(y / scale)][Math.floor(x / scale)] === '#') pc.put(cx + x, y, fill(cx + x, y, h));
        }
      }
    }
    cx += (widths[i] + spacing) * scale;
  });
  return pc;
}
