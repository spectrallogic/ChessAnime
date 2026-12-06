import { OUTLINE, RIM, characterByPiece, type Character, type Faction } from './roster';

export const SW = 48;
export const SH = 72;

export interface Pose {
  bob: number;
  lean: number;
  arm: number;
  /** 0 idle, 1 high, 2 thrust, 3 low, 4 gag prop. */
  weapon: number;
  leg: number;
  crouch: number;
  air: number;
  face: 'calm' | 'smile' | 'shout' | 'focus' | 'oops' | 'wink';
  squash: number;
}

export const IDLE_POSE: Pose = {
  bob: 0, lean: 0, arm: 0, weapon: 0, leg: 0, crouch: 0, air: 0, face: 'calm', squash: 0,
};

class Painter {
  data: Uint8ClampedArray;
  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  pix(x: number, y: number, color: string): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const n = parseInt(color.slice(1), 16);
    const i = (iy * this.w + ix) * 4;
    this.data[i] = (n >> 16) & 255;
    this.data[i + 1] = (n >> 8) & 255;
    this.data[i + 2] = n & 255;
    this.data[i + 3] = 255;
  }
  rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let iy = 0; iy < h; iy++) for (let ix = 0; ix < w; ix++) this.pix(x + ix, y + iy, color);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    for (let y = -ry; y <= ry; y++) {
      const xx = rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1)));
      for (let x = -Math.ceil(xx); x <= xx; x++) this.pix(cx + x, cy + y, color);
    }
  }
  dither(x: number, y: number, w: number, h: number, a: string, b: string): void {
    for (let iy = 0; iy < h; iy++) for (let ix = 0; ix < w; ix++) this.pix(x + ix, y + iy, ((ix + iy) & 1) === 0 ? a : b);
  }
  line(x0: number, y0: number, x1: number, y1: number, color: string): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (let i = 0; i <= n; i++) {
      const t = n === 0 ? 0 : i / n;
      this.pix(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, color);
    }
  }
  outline(faction: Faction): void {
    const src = this.data;
    const out = new Uint8ClampedArray(src);
    const w = this.w;
    const h = this.h;
    const oc = parseInt(OUTLINE[faction].slice(1), 16);
    const rc = parseInt(RIM[faction].slice(1), 16);
    const or = (oc >> 16) & 255, og = (oc >> 8) & 255, ob = oc & 255;
    const rr = (rc >> 16) & 255, rg = (rc >> 8) & 255, rb = rc & 255;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3] === 0) {
          if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) {
            out[i] = or; out[i + 1] = og; out[i + 2] = ob; out[i + 3] = 255;
          }
        } else if (!at(x - 1, y - 1)) {
          out[i] = (src[i]! * 0.35 + rr * 0.65) | 0;
          out[i + 1] = (src[i + 1]! * 0.35 + rg * 0.65) | 0;
          out[i + 2] = (src[i + 2]! * 0.35 + rb * 0.65) | 0;
        }
      }
    }
    this.data = out;
  }
  canvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext('2d')!;
    const copy = new Uint8ClampedArray(new ArrayBuffer(this.data.byteLength));
    copy.set(this.data);
    ctx.putImageData(new ImageData(copy, this.w, this.h), 0, 0);
    return c;
  }
}

function boots(p: Painter, x: number, y: number, c: Character, leg: number): void {
  const { clothDeep, metal, metalShade, trim } = c.colors;
  p.rect(x - 8 + leg, y, 6, 8, clothDeep);
  p.rect(x + 2 - leg, y, 6, 8, clothDeep);
  p.rect(x - 9 + leg, y + 6, 8, 3, metalShade);
  p.rect(x + 1 - leg, y + 6, 8, 3, metalShade);
  p.pix(x - 7 + leg, y + 6, metal);
  p.pix(x + 3 - leg, y + 6, metal);
  p.pix(x - 6 + leg, y + 2, trim);
  p.pix(x + 4 - leg, y + 2, trim);
}

function torso(p: Painter, x: number, y: number, w: number, h: number, c: Character): void {
  const { cloth, clothShade, clothDeep, trim, accent, cape, capeShade } = c.colors;
  p.dither(x - w / 2 - 6, y + 2, 6, h - 2, cape, capeShade);
  p.dither(x + w / 2, y + 2, 6, h - 2, cape, capeShade);
  p.rect(x - w / 2, y, w, h, cloth);
  p.rect(x - w / 2, y + (h * 0.45) | 0, w, (h * 0.55) | 0, clothShade);
  p.rect(x - 1, y, 2, h, trim);
  p.rect(x - w / 2, y + h - 3, w, 3, clothDeep);
  // emblem
  if (c.faction === 'dawn') {
    p.ellipse(x + w / 4, y + 6, 3, 3, accent);
    p.pix(x + w / 4, y + 6, trim);
  } else {
    p.ellipse(x + w / 4, y + 6, 3, 3, accent);
    p.rect(x + w / 4 - 2, y + 6, 4, 1, c.colors.metal);
  }
  // stitches
  for (let i = 0; i < h; i += 3) p.pix(x - w / 2 + 1, y + i, trim);
}

function head(p: Painter, c: Character, cx: number, cy: number, pose: Pose): void {
  const { skin, skinShade, hair, hairShine } = c.colors;
  p.ellipse(cx, cy + 2, 8, 9, skin);
  p.ellipse(cx - 1, cy + 4, 6, 6, skinShade);
  if (c.hair === 'bob') {
    p.ellipse(cx, cy - 1, 10, 9, hair);
    p.rect(cx - 10, cy + 1, 20, 8, hair);
    p.rect(cx - 4, cy - 8, 3, 4, hairShine);
  } else if (c.hair === 'long') {
    p.ellipse(cx, cy - 1, 9, 9, hair);
    p.rect(cx - 12, cy + 2, 7, 26, hair);
    p.rect(cx + 5, cy + 2, 7, 24, hair);
    p.dither(cx - 12, cy + 16, 7, 12, hair, hairShine);
    p.rect(cx - 3, cy - 8, 4, 3, hairShine);
  } else if (c.hair === 'spiky') {
    p.ellipse(cx, cy, 9, 8, hair);
    for (const [dx, dy] of [[-8, -8], [-3, -11], [2, -12], [7, -8], [10, -3]]) p.rect(cx + dx, cy + dy, 3, 6, hair);
    p.pix(cx, cy - 10, hairShine);
  } else if (c.hair === 'bun') {
    p.ellipse(cx, cy, 9, 8, hair);
    p.ellipse(cx + 6, cy - 8, 4, 4, hair);
    p.ellipse(cx - 6, cy - 7, 3, 3, hair);
    p.pix(cx + 6, cy - 9, hairShine);
  } else if (c.hair === 'wave') {
    p.ellipse(cx, cy - 1, 10, 9, hair);
    p.rect(cx - 11, cy + 4, 8, 18, hair);
    p.ellipse(cx - 8, cy + 22, 5, 4, hair);
    p.rect(cx - 2, cy - 8, 5, 3, hairShine);
  } else if (c.hair === 'hood') {
    p.ellipse(cx, cy - 2, 11, 11, c.colors.cape);
    p.ellipse(cx, cy + 1, 8, 8, hair);
    p.rect(cx - 12, cy + 4, 24, 6, c.colors.capeShade);
    p.pix(cx - 2, cy - 8, c.colors.trim);
  } else if (c.hair === 'twin') {
    p.ellipse(cx, cy, 9, 8, hair);
    p.rect(cx - 12, cy + 2, 4, 16, hair);
    p.rect(cx + 8, cy + 2, 4, 16, hair);
    p.ellipse(cx - 10, cy + 18, 3, 3, c.colors.accent);
    p.ellipse(cx + 10, cy + 18, 3, 3, c.colors.accent);
  } else {
    p.ellipse(cx, cy - 1, 9, 8, hair);
    p.rect(cx - 8, cy + 2, 16, 5, hair);
    p.rect(cx - 3, cy - 7, 3, 3, hairShine);
  }
  // bangs
  p.rect(cx - 7, cy - 2, 14, 3, hair);
  p.pix(cx - 5, cy, hair);
  p.pix(cx + 4, cy, hair);
  face(p, c, cx, cy + 3, pose);
}

function face(p: Painter, c: Character, cx: number, cy: number, pose: Pose): void {
  const white = '#fff8f2';
  const iris = c.faction === 'dawn' ? '#3a6ea8' : '#7a4cff';
  const pupil = '#1a1020';
  const wink = pose.face === 'wink';
  const wide = pose.face === 'shout' || pose.face === 'focus';
  const eh = wide ? 5 : 4;
  const drawEye = (x: number, closed: boolean) => {
    if (closed) {
      p.line(x - 2, cy, x + 2, cy, pupil);
      return;
    }
    p.rect(x - 2, cy - 1, 5, eh, white);
    p.rect(x - 1, cy, 3, 3, iris);
    p.pix(x, cy + 1, pupil);
    p.pix(x + 1, cy, white);
  };
  drawEye(cx - 4, wink);
  drawEye(cx + 2, false);
  // brows
  const brow = c.colors.hair;
  if (pose.face === 'focus' || pose.face === 'shout') {
    p.line(cx - 6, cy - 3, cx - 2, cy - 2, brow);
    p.line(cx + 2, cy - 2, cx + 6, cy - 3, brow);
  } else {
    p.line(cx - 6, cy - 3, cx - 2, cy - 3, brow);
    p.line(cx + 2, cy - 3, cx + 6, cy - 3, brow);
  }
  if (c.extra === 'freckles' || c.extra === 'blush' || pose.face === 'oops') {
    p.pix(cx - 6, cy + 3, '#f0a0a0');
    p.pix(cx + 6, cy + 3, '#f0a0a0');
  }
  if (c.extra === 'mask') {
    p.rect(cx - 7, cy - 1, 6, 2, c.colors.trim);
  }
  const mouth = cy + 6;
  if (pose.face === 'smile' || pose.face === 'wink') p.line(cx - 2, mouth, cx + 2, mouth + 1, '#c46a6a');
  else if (pose.face === 'shout') p.rect(cx - 2, mouth, 4, 3, '#6a2030');
  else if (pose.face === 'oops') p.ellipse(cx, mouth, 2, 2, '#6a2030');
  else p.pix(cx, mouth, '#c46a6a');
  if (c.extra === 'fang' && pose.face !== 'calm') p.pix(cx + 1, mouth + 1, white);
  if (c.extra === 'freckles') {
    p.pix(cx - 5, cy + 2, '#e0a080');
    p.pix(cx + 4, cy + 2, '#e0a080');
  }
}

function weapon(p: Painter, c: Character, x: number, y: number, pose: Pose): void {
  const { metal, metalShade, accent, trim } = c.colors;
  if (pose.weapon === 4) {
    // wholesome gag prop: rice ball, fan, or pillow
    if (c.prop === 'rose' || c.weapon === 'whip') {
      p.rect(x, y, 10, 8, '#f4e4c4');
      p.line(x, y + 4, x + 10, y + 4, accent);
    } else if (c.body === 'broad') {
      p.ellipse(x + 4, y + 2, 6, 5, '#f7f1e4');
      p.pix(x + 4, y + 2, accent);
    } else {
      p.ellipse(x + 3, y + 2, 5, 4, '#fff4e0');
      p.rect(x + 1, y + 1, 4, 2, '#2a2018');
    }
    return;
  }
  const lift = pose.weapon === 1 ? -16 : pose.weapon === 2 ? -4 : pose.weapon === 3 ? 8 : 0;
  const yy = y + lift;
  const kind = c.weapon;
  if (kind === 'spear' || kind === 'staff' || kind === 'cane') {
    p.line(x + 3, yy - 18, x + 3, yy + 16, metalShade);
    p.line(x + 4, yy - 18, x + 4, yy + 16, metal);
    p.line(x + 1, yy - 20, x + 6, yy - 8, accent);
    if (kind === 'staff') p.ellipse(x + 3, yy - 22, 4, 4, c.colors.hairShine);
    if (kind === 'cane') p.rect(x, yy - 8, 8, 2, trim);
    if (c.prop === 'lantern') {
      p.rect(x - 6, yy + 2, 7, 8, '#ffd27a');
      p.rect(x - 5, yy + 3, 5, 6, '#fff1c4');
      p.pix(x - 3, yy + 5, '#fff');
    }
  } else if (kind === 'bow') {
    p.line(x + 2, yy - 16, x + 8, yy, trim);
    p.line(x + 8, yy, x + 2, yy + 16, trim);
    p.line(x + 2, yy - 16, x + 2, yy + 16, metal);
    p.rect(x + 8, yy - 1, 8, 2, accent);
  } else if (kind === 'hammer') {
    p.line(x + 4, yy - 8, x + 4, yy + 14, metalShade);
    p.rect(x - 4, yy - 14, 14, 8, metal);
    p.rect(x - 3, yy - 13, 12, 3, c.colors.hairShine);
    p.pix(x + 2, yy - 11, accent);
  } else if (kind === 'crescents' || kind === 'kunai') {
    p.line(x, yy - 12, x + 8, yy + 4, metal);
    p.line(x + 1, yy - 12, x + 9, yy + 4, metalShade);
    p.line(x + 6, yy - 4, x + 14, yy - 14, accent);
  } else if (kind === 'rapier' || kind === 'sunblade') {
    p.line(x + 6, yy - 18, x + 6, yy + 8, metal);
    p.line(x + 7, yy - 16, x + 7, yy + 8, '#ffffff');
    p.rect(x + 2, yy + 8, 9, 2, trim);
    p.ellipse(x + 6, yy + 13, 2, 2, accent);
  } else if (kind === 'ribbon') {
    p.line(x, yy - 8, x + 14, yy + 10, accent);
    p.line(x + 2, yy - 14, x + 10, yy + 4, c.colors.hairShine);
    p.ellipse(x + 12, yy + 10, 3, 2, trim);
  } else if (kind === 'axe') {
    p.line(x + 4, yy - 6, x + 4, yy + 16, metalShade);
    p.ellipse(x + 8, yy - 8, 7, 6, metal);
    p.pix(x + 8, yy - 8, '#fff');
  } else if (kind === 'whip') {
    p.line(x + 2, yy - 4, x + 14, yy - 12, accent);
    p.line(x + 14, yy - 12, x + 8, yy + 8, trim);
    p.ellipse(x + 8, yy + 10, 2, 2, c.colors.accent);
  }
}

function prop(p: Painter, c: Character, x: number, y: number): void {
  const col = c.colors;
  if (c.prop === 'fox') {
    p.ellipse(x - 14, y + 8, 6, 4, '#ffb15a');
    p.rect(x - 18, y + 4, 3, 4, '#ffb15a');
    p.pix(x - 16, y + 7, '#2a1608');
    p.pix(x - 12, y + 10, '#fff');
  } else if (c.prop === 'shield') {
    p.ellipse(x - 14, y - 2, 6, 8, col.metal);
    p.ellipse(x - 14, y - 2, 3, 4, col.accent);
  } else if (c.prop === 'ofuda') {
    p.rect(x - 16, y - 6, 5, 8, '#fff6e4');
    p.pix(x - 14, y - 3, col.accent);
  } else if (c.prop === 'rose') {
    p.ellipse(x - 12, y - 4, 3, 3, col.accent);
    p.pix(x - 12, y - 1, '#2a6a38');
  } else if (c.prop === 'moon') {
    p.ellipse(x - 14, y - 8, 4, 4, col.hairShine);
    p.ellipse(x - 12, y - 8, 3, 3, col.cape);
  } else if (c.prop === 'monocle') {
    p.ellipse(x + 6, y - 18, 3, 3, '#d7ecff');
    p.pix(x + 8, y - 14, col.metal);
  } else if (c.prop === 'candles') {
    p.rect(x - 2, y - 28, 2, 5, col.trim);
    p.pix(x - 2, y - 30, '#fff1c0');
    p.pix(x - 1, y - 31, '#ffb45a');
  } else if (c.prop === 'bat') {
    p.pix(x + 14, y - 20, col.clothDeep);
    p.pix(x + 16, y - 21, col.clothDeep);
    p.pix(x + 15, y - 19, col.accent);
  } else if (c.prop === 'scarf') {
    p.rect(x - 6, y - 8, 12, 2, col.accent);
    p.rect(x + 4, y - 6, 3, 10, col.accent);
  } else if (c.prop === 'bell' && c.piece === 'K') {
    p.rect(x - 3, y - 30, 6, 3, col.accent);
    p.pix(x - 1, y - 32, col.metal);
  }
}

function paint(c: Character, pose: Pose): HTMLCanvasElement {
  const p = new Painter(SW, SH);
  const lean = pose.lean;
  const air = pose.air;
  const crouch = pose.crouch;
  const bob = pose.bob ? -1 : 0;
  const ground = 62 - air + crouch + bob;
  const cx = 22 + lean;
  const broad = c.body === 'broad' ? 16 : c.body === 'small' ? 12 : 14;
  const tall = c.body === 'small' ? 0 : 2;
  if (pose.squash) {
    /* landing squash is applied by the caller via transform; keep silhouette */
  }
  p.ellipse(cx, ground + 6, 10, 2, '#000000');
  // shadow is black; we'll leave it and not worry — actually black full pixels. Make it translucent by skipping outline later? It's opaque. Use a dark purple.
  p.ellipse(cx, ground + 6, 10, 2, c.faction === 'dawn' ? '#3a2848' : '#140810');
  boots(p, cx, ground - 8, c, pose.leg);
  p.rect(cx - 5 + pose.leg, ground - 20 - tall, 4, 12, c.colors.clothDeep);
  p.rect(cx + 1 - pose.leg, ground - 20 - tall, 4, 12, c.colors.clothShade);
  torso(p, cx, ground - 36 - tall, broad, 18 + tall, c);
  // arms
  const handY = ground - 28 - tall + pose.arm;
  p.rect(cx - broad / 2 - 3, ground - 34 - tall, 3, 12, c.colors.cloth);
  p.rect(cx + broad / 2, ground - 32 - tall, 3, 10, c.colors.clothShade);
  p.rect(cx + broad / 2, handY, 4, 4, c.colors.skin);
  p.rect(cx - broad / 2 - 4, ground - 24, 4, 4, c.colors.skinShade);
  head(p, c, cx, ground - 46 - tall, pose);
  if (c.piece === 'K' || c.piece === 'k') {
    p.rect(cx - 7, ground - 58 - tall, 14, 3, c.colors.trim);
    p.rect(cx - 2, ground - 62 - tall, 4, 4, c.colors.accent);
    if (c.piece === 'k') {
      p.pix(cx - 4, ground - 60 - tall, '#fff1c0');
      p.pix(cx + 3, ground - 61 - tall, '#ffb45a');
    }
  }
  if (c.piece === 'Q' || c.piece === 'q') {
    p.rect(cx - 6, ground - 57 - tall, 12, 2, c.colors.metal);
    p.pix(cx, ground - 59 - tall, c.colors.accent);
  }
  prop(p, c, cx, ground - 24);
  weapon(p, c, cx + 10, handY, pose);
  p.outline(c.faction);
  return p.canvas();
}

const cache = new Map<string, HTMLCanvasElement>();

function keyOf(piece: string, pose: Pose): string {
  return [
    piece,
    pose.bob ? 1 : 0,
    pose.lean | 0,
    pose.arm | 0,
    pose.weapon | 0,
    pose.leg | 0,
    pose.crouch | 0,
    pose.air > 2 ? 1 : 0,
    pose.face,
    pose.squash ? 1 : 0,
  ].join(':');
}

export function spriteFor(piece: string, pose: Pose = IDLE_POSE): HTMLCanvasElement {
  const key = keyOf(piece, pose);
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = paint(characterByPiece(piece), pose);
  cache.set(key, canvas);
  return canvas;
}

export function blitSprite(
  ctx: CanvasRenderingContext2D,
  piece: string,
  x: number,
  y: number,
  scale: number,
  pose: Pose = IDLE_POSE,
  flip = false,
): void {
  const spr = spriteFor(piece, pose);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x | 0, y | 0);
  if (flip) ctx.scale(-1, 1);
  const dw = SW * scale;
  const dh = SH * scale;
  ctx.drawImage(spr, flip ? -dw / 2 : -dw / 2, -dh, dw, dh);
  ctx.restore();
}
