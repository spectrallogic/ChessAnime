/**
 * Fighter art contract.
 *
 * Drop transparent PNGs at:
 *   assets/gen/fighters/{white|black}_{pawn|knight|bishop|rook|queen|king}_{portrait|idle|attack|hit|ko}.png
 *
 * portrait is a 384×384 bust, centered.
 * idle, attack, hit, and ko are 320×320, feet 4px above the bottom, anchored bottom-center.
 * White faces right. Black faces left. Do not mirror a loaded sprite that already faces its side.
 * Backgrounds: bg_versus.png, bg_arena_throne.png, bg_arena_board.png, bg_arena_rooftop.png (1280×720).
 * A missing file falls back to a procedural chess-piece fighter.
 */

export const FIGHTER_SIDES = ['white', 'black'] as const;
export const FIGHTER_ROLES = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'] as const;
export const FIGHTER_POSES = ['portrait', 'idle', 'attack', 'hit', 'ko'] as const;

export type FighterSide = (typeof FIGHTER_SIDES)[number];
export type FighterRole = (typeof FIGHTER_ROLES)[number];
export type FighterPose = (typeof FIGHTER_POSES)[number];

export const FIGHTER_SPEC = {
  portrait: { width: 384, height: 384 },
  pose: { width: 320, height: 320 },
  background: { width: 1280, height: 720 },
} as const;

export const FIGHTER_BACKGROUNDS = ['bg_versus', 'bg_arena_throne', 'bg_arena_board', 'bg_arena_rooftop'] as const;
export type FighterBackground = (typeof FIGHTER_BACKGROUNDS)[number];

const ROLE_OF: Record<string, FighterRole> = {
  p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king',
};

export function pieceParts(piece: string): { side: FighterSide; role: FighterRole } {
  const side: FighterSide = piece === piece.toUpperCase() ? 'white' : 'black';
  const role = ROLE_OF[piece.toLowerCase()] ?? 'pawn';
  return { side, role };
}

export function fighterFile(side: FighterSide, role: FighterRole, pose: FighterPose): string {
  return `fighters/${side}_${role}_${pose}.png`;
}

/** Paths relative to the site root, ready to drop into assets/gen. */
export function fighterAssetPaths(): string[] {
  const out: string[] = [];
  for (const side of FIGHTER_SIDES) {
    for (const role of FIGHTER_ROLES) {
      for (const pose of FIGHTER_POSES) out.push(`assets/gen/${fighterFile(side, role, pose)}`);
    }
  }
  return out;
}

export function fighterHeightScale(piece: string): number {
  const role = pieceParts(piece).role;
  if (role === 'pawn') return 0.8;
  if (role === 'knight' || role === 'bishop') return 0.92;
  if (role === 'rook') return 0.98;
  return 1;
}

const loaded = new Map<string, HTMLImageElement>();
const backgrounds = new Map<string, HTMLImageElement>();
let fighterReady: Promise<void> = Promise.resolve();

export function whenFightersReady(): Promise<void> {
  return fighterReady;
}

export function fighterBackdrop(id: FighterBackground): HTMLImageElement | null {
  return backgrounds.get(id) ?? null;
}

export function fighterImage(piece: string, pose: FighterPose): HTMLImageElement | null {
  const { side, role } = pieceParts(piece);
  return loaded.get(`${side}_${role}_${pose}`) ?? null;
}

export function loadFighters(base?: string): Promise<void> {
  if (typeof Image === 'undefined') {
    fighterReady = Promise.resolve();
    return fighterReady;
  }
  const root = base ?? (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : '/');
  const jobs: Promise<void>[] = [];
  for (const side of FIGHTER_SIDES) {
    for (const role of FIGHTER_ROLES) {
      for (const pose of FIGHTER_POSES) {
        const key = `${side}_${role}_${pose}`;
        const src = `${root}assets/gen/${fighterFile(side, role, pose)}`;
        jobs.push(loadImage(src).then((image) => {
          if (image) loaded.set(key, image);
        }));
      }
    }
  }
  for (const id of FIGHTER_BACKGROUNDS) {
    const src = `${root}assets/gen/fighters/${id}.png`;
    jobs.push(loadImage(src).then((image) => {
      if (image) backgrounds.set(id, image);
    }));
  }
  fighterReady = Promise.all(jobs).then(() => undefined);
  return fighterReady;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 0 ? image : null);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export interface DrawFighterOpts {
  face?: 'left' | 'right';
  impact?: boolean;
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  piece: string,
  pose: FighterPose,
  x: number,
  y: number,
  height: number,
  opts: DrawFighterOpts = {},
): void {
  const natural = piece === piece.toUpperCase() ? 'right' : 'left';
  const face = opts.face ?? natural;
  const image = fighterImage(piece, pose);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (image) {
    blit(ctx, image, pose, x, y, height, face !== natural, opts.impact === true);
  } else {
    const sprite = procedural(piece, pose);
    if (!sprite) {
      ctx.restore();
      return;
    }
    ctx.translate(x, y);
    if (face === 'left') ctx.scale(-1, 1);
    const dh = height;
    const dw = height * (sprite.width / sprite.height);
    const dx = -dw / 2;
    const dy = pose === 'portrait' ? -dh / 2 : -dh;
    if (opts.impact) blitImpact(ctx, sprite, dx, dy, dw, dh);
    else ctx.drawImage(sprite, dx, dy, dw, dh);
  }
  ctx.restore();
}

function blit(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  pose: FighterPose,
  x: number,
  y: number,
  height: number,
  flip: boolean,
  impact: boolean,
): void {
  const sw = imageWidth(image);
  const sh = imageHeight(image);
  if (!sw || !sh) return;
  const dh = height;
  const dw = height * (sw / sh);
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const dx = -dw / 2;
  const dy = pose === 'portrait' ? -dh / 2 : -dh;
  if (impact) blitImpact(ctx, image, dx, dy, dw, dh);
  else ctx.drawImage(image, dx, dy, dw, dh);
  ctx.restore();
}

const whites = new WeakMap<CanvasImageSource, HTMLCanvasElement>();

function blitImpact(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  let scratch = whites.get(image);
  if (!scratch && typeof document !== 'undefined') {
    const sw = Math.max(1, Math.round(imageWidth(image)));
    const sh = Math.max(1, Math.round(imageHeight(image)));
    scratch = document.createElement('canvas');
    scratch.width = sw;
    scratch.height = sh;
    const sctx = scratch.getContext('2d');
    if (sctx) {
      sctx.drawImage(image, 0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = '#fff6e4';
      sctx.fillRect(0, 0, sw, sh);
    }
    whites.set(image, scratch);
  }
  if (scratch) ctx.drawImage(scratch, dx, dy, dw, dh);
  else ctx.drawImage(image, dx, dy, dw, dh);
}

function imageWidth(image: CanvasImageSource): number {
  if (image instanceof HTMLImageElement) return image.naturalWidth;
  if (image instanceof HTMLCanvasElement) return image.width;
  return 0;
}

function imageHeight(image: CanvasImageSource): number {
  if (image instanceof HTMLImageElement) return image.naturalHeight;
  if (image instanceof HTMLCanvasElement) return image.height;
  return 0;
}

const sprites = new Map<string, HTMLCanvasElement>();

function procedural(piece: string, pose: FighterPose): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${piece}:${pose}`;
  const hit = sprites.get(key);
  if (hit) return hit;
  const portrait = pose === 'portrait';
  const canvas = document.createElement('canvas');
  canvas.width = portrait ? 128 : 96;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  if (portrait) paintPortrait(ctx, piece);
  else if (pose === 'ko') paintKo(ctx, piece);
  else paintBody(ctx, piece, pose);
  sprites.set(key, canvas);
  return canvas;
}

interface Pal {
  outline: string;
  skin: string;
  skinShade: string;
  hair: string;
  cloth: string;
  clothShade: string;
  metal: string;
  metalShade: string;
  accent: string;
  eye: string;
  blush: string;
  mouth: string;
}

function palette(piece: string): Pal {
  if (piece === piece.toUpperCase()) {
    return {
      outline: '#2a1608',
      skin: '#f6d2b4',
      skinShade: '#e0a784',
      hair: '#ff8fb3',
      cloth: '#fff1d4',
      clothShade: '#e7c48a',
      metal: '#ffe7a3',
      metalShade: '#c8963a',
      accent: '#3aa0f0',
      eye: '#24160c',
      blush: '#ff8aa8',
      mouth: '#a84858',
    };
  }
  return {
    outline: '#ffe0a8',
    skin: '#f6d2c4',
    skinShade: '#d09890',
    hair: '#d7c6ff',
    cloth: '#4a2c6a',
    clothShade: '#2a1840',
    metal: '#e7c27a',
    metalShade: '#8a6230',
    accent: '#ff5f8a',
    eye: '#140810',
    blush: '#ff8aa0',
    mouth: '#ffd0d8',
  };
}

function roleOf(piece: string): FighterRole {
  return pieceParts(piece).role;
}

function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, outline: string): void {
  ctx.fillStyle = outline;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const ny = ry === 0 ? 0 : y / ry;
    const nx = Math.round(rx * Math.sqrt(Math.max(0, 1 - ny * ny)));
    ctx.fillRect(cx - nx, cy + y, nx * 2 + 1, 1);
  }
}

function discBlock(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill: string, outline: string): void {
  disc(ctx, cx, cy, rx + 2, ry + 2, outline);
  disc(ctx, cx, cy, rx, ry, fill);
}

function paintBody(ctx: CanvasRenderingContext2D, piece: string, pose: 'idle' | 'attack' | 'hit'): void {
  const pal = palette(piece);
  const role = roleOf(piece);
  const lean = pose === 'attack' ? 8 : pose === 'hit' ? -8 : 0;
  ctx.save();
  ctx.translate(lean, pose === 'hit' ? 2 : 0);
  if (role === 'queen' || role === 'king' || role === 'bishop') {
    block(ctx, 18, 64, 52, 48, pal.accent, pal.outline);
    block(ctx, 24, 70, 40, 38, pal.clothShade, pal.outline);
  }
  const step = pose === 'attack' ? 8 : 0;
  block(ctx, 30, 98, 12, 18, pal.clothShade, pal.outline);
  block(ctx, 52 + step, 98, 12, 18, pal.cloth, pal.outline);
  block(ctx, 28, 112, 16, 8, pal.metalShade, pal.outline);
  block(ctx, 50 + step, 112, 16, 8, pal.metal, pal.outline);
  const top = role === 'pawn' ? 72 : 60;
  const bh = role === 'pawn' ? 30 : 42;
  block(ctx, 28, top, 36, bh, pal.cloth, pal.outline);
  block(ctx, 28, top, 10, bh, pal.clothShade, pal.outline);
  block(ctx, 30, top + bh - 8, 32, 5, pal.metal, pal.outline);
  block(ctx, 42, top + bh - 9, 6, 6, pal.accent, pal.outline);
  if (pose === 'attack') {
    block(ctx, 16, top + 8, 12, 8, pal.skinShade, pal.outline);
    block(ctx, 62, top + 6, 20, 8, pal.skin, pal.outline);
    weapon(ctx, pal, role, top);
  } else if (pose === 'hit') {
    block(ctx, 14, top - 6, 10, 16, pal.skin, pal.outline);
    block(ctx, 66, top + 12, 10, 14, pal.skinShade, pal.outline);
  } else {
    block(ctx, 16, top + 6, 10, 20, pal.skin, pal.outline);
    block(ctx, 68, top + 6, 10, 20, pal.skinShade, pal.outline);
    block(ctx, 76, top + 16, 4, 14, pal.metal, pal.outline);
  }
  paintHead(ctx, pal, role, pose);
  ctx.restore();
}

function weapon(ctx: CanvasRenderingContext2D, pal: Pal, role: FighterRole, top: number): void {
  const y = top + 6;
  if (role === 'pawn' || role === 'knight') {
    block(ctx, 82, y + 2, 12, 4, pal.metal, pal.outline);
    block(ctx, 78, y - 1, 8, 10, pal.accent, pal.outline);
  } else if (role === 'bishop') {
    block(ctx, 84, y - 14, 4, 28, pal.metal, pal.outline);
    block(ctx, 78, y - 18, 14, 6, pal.accent, pal.outline);
  } else if (role === 'rook') {
    block(ctx, 80, y - 4, 14, 12, pal.metalShade, pal.outline);
    block(ctx, 84, y + 8, 4, 8, pal.metal, pal.outline);
  } else if (role === 'queen') {
    block(ctx, 84, y - 12, 4, 22, pal.metal, pal.outline);
    block(ctx, 78, y - 16, 14, 6, pal.accent, pal.outline);
  } else {
    block(ctx, 84, y - 14, 4, 24, pal.metal, pal.outline);
    block(ctx, 78, y - 16, 16, 5, pal.metalShade, pal.outline);
  }
}

function paintHead(ctx: CanvasRenderingContext2D, pal: Pal, role: FighterRole, pose: string): void {
  if (role === 'pawn') {
    block(ctx, 40, 18, 10, 8, pal.hair, pal.outline);
    discBlock(ctx, 48, 40, 18, 16, pal.metal, pal.outline);
    disc(ctx, 48, 44, 11, 10, pal.skin);
    block(ctx, 38, 30, 6, 4, '#fffaf0', pal.outline);
    face(ctx, pal, 48, 44, pose);
    block(ctx, 32, 54, 32, 6, pal.metalShade, pal.outline);
    return;
  }
  if (role === 'knight') {
    block(ctx, 16, 20, 14, 26, pal.hair, pal.outline);
    block(ctx, 20, 10, 8, 14, pal.hair, pal.outline);
    block(ctx, 22, 14, 4, 6, pal.skin, pal.outline);
    discBlock(ctx, 40, 34, 16, 14, pal.cloth, pal.outline);
    discBlock(ctx, 62, 42, 14, 8, pal.cloth, pal.outline);
    block(ctx, 50, 36, 12, 8, pal.cloth, pal.outline);
    block(ctx, 70, 40, 4, 3, pal.eye, pal.outline);
    horseEye(ctx, pal, pose);
    return;
  }
  if (role === 'rook') {
    for (const x of [26, 42, 58]) block(ctx, x, 8, 12, 12, pal.cloth, pal.outline);
    block(ctx, 24, 16, 48, 36, pal.cloth, pal.outline);
    block(ctx, 24, 16, 12, 36, pal.clothShade, pal.outline);
    block(ctx, 28, 44, 40, 4, pal.metal, pal.outline);
    face(ctx, pal, 48, 32, pose);
    return;
  }
  if (role === 'bishop') {
    for (let i = 0; i < 14; i++) {
      const w = 6 + i * 2;
      block(ctx, 48 - Math.floor(w / 2), 8 + i, w, 2, i < 3 ? pal.metal : pal.cloth, pal.outline);
    }
    block(ctx, 46, 12, 4, 14, pal.accent, pal.outline);
    block(ctx, 22, 36, 10, 22, pal.hair, pal.outline);
    block(ctx, 64, 36, 10, 22, pal.hair, pal.outline);
    discBlock(ctx, 48, 46, 14, 12, pal.skin, pal.outline);
    face(ctx, pal, 48, 46, pose);
    return;
  }
  if (role === 'queen') {
    for (const x of [22, 34, 48, 62, 74]) {
      block(ctx, x - 4, 6, 8, 14, pal.metal, pal.outline);
      block(ctx, x - 2, 2, 4, 6, pal.accent, pal.outline);
    }
    block(ctx, 20, 16, 56, 8, pal.metalShade, pal.outline);
    block(ctx, 44, 16, 8, 8, pal.accent, pal.outline);
    block(ctx, 16, 24, 12, 36, pal.hair, pal.outline);
    block(ctx, 68, 24, 12, 36, pal.hair, pal.outline);
    discBlock(ctx, 48, 40, 15, 14, pal.skin, pal.outline);
    face(ctx, pal, 48, 40, pose);
    return;
  }
  block(ctx, 44, 0, 8, 16, pal.metal, pal.outline);
  block(ctx, 36, 4, 24, 6, pal.metal, pal.outline);
  block(ctx, 46, 2, 4, 10, pal.accent, pal.outline);
  block(ctx, 24, 14, 48, 10, pal.metalShade, pal.outline);
  block(ctx, 28, 16, 40, 6, pal.metal, pal.outline);
  block(ctx, 18, 28, 10, 20, pal.hair, pal.outline);
  block(ctx, 68, 28, 10, 20, pal.hair, pal.outline);
  discBlock(ctx, 48, 42, 15, 13, pal.skin, pal.outline);
  face(ctx, pal, 48, 42, pose);
}

function face(ctx: CanvasRenderingContext2D, pal: Pal, cx: number, cy: number, pose: string): void {
  if (pose === 'hit' || pose === 'ko') {
    markX(ctx, cx - 10, cy - 3, pal.eye);
    markX(ctx, cx + 4, cy - 3, pal.eye);
    block(ctx, cx - 4, cy + 6, 8, 4, pal.mouth, pal.outline);
    return;
  }
  if (pose === 'attack') {
    block(ctx, cx - 12, cy - 8, 8, 2, pal.eye, pal.outline);
    block(ctx, cx + 4, cy - 9, 8, 2, pal.eye, pal.outline);
  }
  const look = pose === 'attack' ? 2 : 1;
  block(ctx, cx - 12, cy - 4, 8, 7, '#fffaf4', pal.outline);
  block(ctx, cx + 4, cy - 4, 8, 7, '#fffaf4', pal.outline);
  block(ctx, cx - 9 + look, cy - 2, 4, 5, pal.accent, pal.outline);
  block(ctx, cx + 7 + look, cy - 2, 4, 5, pal.accent, pal.outline);
  block(ctx, cx - 8 + look, cy - 1, 2, 3, pal.eye, pal.outline);
  block(ctx, cx + 8 + look, cy - 1, 2, 3, pal.eye, pal.outline);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 10 + look, cy - 3, 2, 2);
  ctx.fillRect(cx + 6 + look, cy - 3, 2, 2);
  block(ctx, cx - 15, cy + 4, 4, 2, pal.blush, pal.outline);
  block(ctx, cx + 11, cy + 4, 4, 2, pal.blush, pal.outline);
  if (pose === 'attack') block(ctx, cx - 4, cy + 7, 8, 4, pal.mouth, pal.outline);
  else block(ctx, cx - 3, cy + 7, 6, 2, pal.mouth, pal.outline);
}

function horseEye(ctx: CanvasRenderingContext2D, pal: Pal, pose: string): void {
  if (pose === 'hit' || pose === 'ko') {
    markX(ctx, 32, 26, pal.eye);
    return;
  }
  block(ctx, 32, 26, 12, 10, '#fffaf4', pal.outline);
  block(ctx, 36, 28, 6, 7, pal.accent, pal.outline);
  block(ctx, 38, 30, 3, 4, pal.eye, pal.outline);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(34, 28, 2, 2);
}

function markX(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(x + i, y + i, 2, 2);
    ctx.fillRect(x + 5 - i, y + i, 2, 2);
  }
}

function paintKo(ctx: CanvasRenderingContext2D, piece: string): void {
  const pal = palette(piece);
  const role = roleOf(piece);
  block(ctx, 10, 96, 76, 16, pal.cloth, pal.outline);
  block(ctx, 8, 88, 22, 20, role === 'pawn' ? pal.metal : pal.skin, pal.outline);
  if (role === 'queen' || role === 'king') {
    block(ctx, 8, 78, 8, 12, pal.metal, pal.outline);
    block(ctx, 16, 74, 6, 8, pal.accent, pal.outline);
  } else if (role === 'rook') {
    block(ctx, 8, 78, 8, 10, pal.cloth, pal.outline);
    block(ctx, 18, 78, 8, 10, pal.cloth, pal.outline);
  } else if (role === 'knight') {
    block(ctx, 26, 90, 16, 10, pal.cloth, pal.outline);
  } else if (role === 'bishop') {
    block(ctx, 12, 76, 8, 14, pal.metal, pal.outline);
  }
  markX(ctx, 10, 92, pal.eye);
  block(ctx, 70, 100, 14, 8, pal.metalShade, pal.outline);
  star(ctx, 30, 70, pal.metal);
  star(ctx, 48, 62, pal.accent);
  star(ctx, 64, 74, pal.metal);
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y, 2, 6);
  ctx.fillRect(x, y + 2, 6, 2);
}

function paintPortrait(ctx: CanvasRenderingContext2D, piece: string): void {
  const body = document.createElement('canvas');
  body.width = 96;
  body.height = 128;
  const bctx = body.getContext('2d');
  if (!bctx) return;
  bctx.imageSmoothingEnabled = false;
  paintBody(bctx, piece, 'idle');
  const role = roleOf(piece);
  const sy = role === 'pawn' ? 14 : role === 'knight' ? 6 : 0;
  const sx = role === 'knight' ? 8 : 16;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(body, sx, sy, 64, 64, 0, 0, 128, 128);
}
