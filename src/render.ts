import type { Game, Move } from './chess';
import { inCheck, kindOf, sqName } from './chess';
import { drawArena } from './arenas';
import type { ArenaId } from './roster';
import { blitSprite, type Pose, IDLE_POSE } from './sprites';
import { boardArt, pieceImage } from './artpack';

export interface BoardGeom {
  x: number;
  y: number;
  cell: number;
}

const FRAME_W = 706;
const FRAME_H = 740;
const INNER = 512;
const OFF_X = 92;
const OFF_Y = 127;

export function layoutBoard(w: number, h: number): BoardGeom {
  const wide = w >= 980;
  const marginX = wide ? 300 : 6;
  const marginY = wide ? 8 : 4;
  const bottom = wide ? 12 : Math.min(210, h * 0.3);
  const availW = w - marginX - (wide ? 12 : 6);
  const availH = h - marginY - bottom;
  const aspect = FRAME_W / FRAME_H;
  let fw = availW;
  let fh = fw / aspect;
  if (fh > availH) {
    fh = availH;
    fw = fh * aspect;
  }
  const scale = fw / FRAME_W;
  const cell = (INNER * scale) / 8;
  const originX = (wide ? 8 : 0) + (w - (wide ? marginX : 0) - fw) / 2;
  const originY = marginY + Math.max(0, (availH - fh) / 2);
  return { x: originX + OFF_X * scale, y: originY + OFF_Y * scale, cell };
}

export function squareAt(geom: BoardGeom, px: number, py: number, flip: boolean): number | null {
  const sx = Math.floor((px - geom.x) / geom.cell);
  const sy = Math.floor((py - geom.y) / geom.cell);
  if (sx < 0 || sy < 0 || sx > 7 || sy > 7) return null;
  const file = flip ? 7 - sx : sx;
  const rank = flip ? sy : 7 - sy;
  return rank * 8 + file;
}

function screenOf(geom: BoardGeom, sq: number, flip: boolean): { sx: number; sy: number } {
  const file = sq & 7;
  const rank = sq >> 3;
  return {
    sx: flip ? 7 - file : file,
    sy: flip ? rank : 7 - rank,
  };
}

export interface DrawOpts {
  game: Game;
  geom: BoardGeom;
  arena: ArenaId;
  time: number;
  reduce: boolean;
  flip: boolean;
  selected: number | null;
  legal: Move[];
  lastFrom: number | null;
  lastTo: number | null;
  shake: number;
  anim: { from: number; to: number; t: number } | null;
  hide: number | null;
}

export function drawWorld(ctx: CanvasRenderingContext2D, w: number, h: number, opts: DrawOpts): void {
  ctx.clearRect(0, 0, w, h);
  drawArena(ctx, w, h, opts.arena, opts.time, opts.reduce);
  ctx.save();
  if (!opts.reduce && opts.shake > 0.2) {
    const mag = Math.min(4, opts.shake);
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  const packed = boardArt();
  if (packed?.frame && packed.light && packed.dark) drawPackedBoard(ctx, opts);
  else {
    drawFrame(ctx, opts.geom, opts.arena);
    drawSquares(ctx, opts);
  }
  drawPieces(ctx, opts);
  ctx.restore();
}

function drawPackedBoard(ctx: CanvasRenderingContext2D, opts: DrawOpts): void {
  const packed = boardArt();
  if (!packed?.frame || !packed.light || !packed.dark) return;
  const { geom } = opts;
  const scale = (geom.cell * 8) / packed.art.squares.size / 8;
  const ox = geom.x - packed.art.squares.x * scale;
  const oy = geom.y - packed.art.squares.y * scale;
  ctx.imageSmoothingEnabled = false;
  for (let sq = 0; sq < 64; sq++) {
    const { sx, sy } = screenOf(geom, sq, opts.flip);
    const darkSq = ((sq & 7) + (sq >> 3)) % 2 === 1;
    const tile = darkSq ? packed.dark : packed.light;
    const x = Math.round(geom.x + sx * geom.cell);
    const y = Math.round(geom.y + sy * geom.cell);
    const size = Math.ceil(geom.cell);
    ctx.drawImage(tile, x, y, size, size);
  }
  paintSquareMarks(ctx, opts);
  ctx.drawImage(packed.frame, ox, oy, packed.art.w * scale, packed.art.h * scale);
}

function drawFrame(ctx: CanvasRenderingContext2D, geom: BoardGeom, arena: ArenaId): void {
  const { x, y, cell } = geom;
  const size = cell * 8;
  const pad = Math.max(10, cell * 0.18);
  ctx.fillStyle = 'rgba(12,6,16,0.35)';
  ctx.fillRect(x - pad + 8, y - pad + 10, size + pad * 2, size + pad * 2);
  const wood = arena === 'dojo' ? '#6a3a2a' : arena === 'bamboo' ? '#1e3a28' : '#3a2030';
  const gold = arena === 'nave' ? '#e7b0c0' : '#f0d090';
  ctx.fillStyle = wood;
  ctx.fillRect(x - pad, y - pad, size + pad * 2, size + pad * 2);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - pad + 3, y - pad + 3, size + pad * 2 - 6, size + pad * 2 - 6);
  ctx.strokeStyle = '#1a0c14';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, size + 4, size + 4);
  // corner ornaments
  for (const [cx, cy] of [
    [x - pad + 6, y - pad + 6],
    [x + size + pad - 14, y - pad + 6],
    [x - pad + 6, y + size + pad - 14],
    [x + size + pad - 14, y + size + pad - 14],
  ]) {
    ctx.fillStyle = gold;
    ctx.fillRect(cx, cy, 8, 8);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(cx + 2, cy + 2, 3, 3);
  }
}

function drawSquares(ctx: CanvasRenderingContext2D, opts: DrawOpts): void {
  const { geom, game, flip, selected, legal, lastFrom, lastTo, reduce, time } = opts;
  const light = opts.arena === 'dojo' ? '#f6e2c8' : '#f3d7b4';
  const dark = opts.arena === 'bamboo' ? '#5ea878' : opts.arena === 'abyss' ? '#7a6898' : '#c48b72';
  ctx.font = `${Math.max(10, geom.cell * 0.16)}px ui-monospace, monospace`;
  ctx.textBaseline = 'top';
  for (let sq = 0; sq < 64; sq++) {
    const { sx, sy } = screenOf(geom, sq, flip);
    const x = geom.x + sx * geom.cell;
    const y = geom.y + sy * geom.cell;
    const darkSq = ((sq & 7) + (sq >> 3)) % 2 === 1;
    ctx.fillStyle = darkSq ? dark : light;
    ctx.fillRect(x, y, geom.cell, geom.cell);
    // inner texture
    ctx.fillStyle = darkSq ? 'rgba(255,255,255,0.05)' : 'rgba(90,40,40,0.06)';
    for (let i = 4; i < geom.cell; i += 6) ctx.fillRect(x + i, y + 3, 2, 2);
    if (sy === 7) {
      ctx.fillStyle = darkSq ? '#f6e6c8' : '#4a2030';
      ctx.fillText(sqName(sq)[0]!, x + 3, y + geom.cell - Math.max(12, geom.cell * 0.2));
    }
    if (sx === 0) {
      ctx.fillStyle = darkSq ? '#f6e6c8' : '#4a2030';
      ctx.fillText(sqName(sq)[1]!, x + 3, y + 2);
    }
  }
  paintSquareMarks(ctx, opts);
}

function paintSquareMarks(ctx: CanvasRenderingContext2D, opts: DrawOpts): void {
  const { geom, game, flip, selected, legal, lastFrom, lastTo, reduce, time } = opts;
  for (let sq = 0; sq < 64; sq++) {
    const { sx, sy } = screenOf(geom, sq, flip);
    const x = geom.x + sx * geom.cell;
    const y = geom.y + sy * geom.cell;
    if (sq === lastFrom || sq === lastTo) {
      ctx.fillStyle = 'rgba(255, 214, 120, 0.38)';
      ctx.fillRect(x, y, geom.cell, geom.cell);
    }
    if (sq === selected) {
      ctx.fillStyle = 'rgba(255, 244, 200, 0.45)';
      ctx.fillRect(x, y, geom.cell, geom.cell);
    }
    const king = game.board[sq];
    if (king && kindOf(king) === 'k' && inCheck(game, king === 'K' ? 'w' : 'b')) {
      const pulse = reduce ? 0.45 : 0.35 + (Math.sin(time * 2.2) * 0.5 + 0.5) * 0.25;
      ctx.strokeStyle = `rgba(255, 196, 96, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 3, y + 3, geom.cell - 6, geom.cell - 6);
    }
  }
  for (const m of legal) {
    if (m.from !== selected) continue;
    const { sx, sy } = screenOf(geom, m.to, flip);
    const cx = geom.x + sx * geom.cell + geom.cell / 2;
    const cy = geom.y + sy * geom.cell + geom.cell / 2;
    ctx.fillStyle = game.board[m.to] || m.enPassant ? 'rgba(90,20,30,0.35)' : 'rgba(40,20,30,0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, game.board[m.to] || m.enPassant ? geom.cell * 0.34 : geom.cell * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
}

const rimCache = new Map<string, HTMLCanvasElement>();

/** Two-pixel outline so black pieces separate from dark squares and white pieces from light ones. */
function outlinedPiece(piece: string, image: HTMLImageElement): HTMLCanvasElement {
  const cached = rimCache.get(piece);
  if (cached) return cached;
  const black = piece === piece.toLowerCase();
  const rim = black ? [255, 224, 168] : [42, 22, 12];
  const pad = 2;
  const sw = image.naturalWidth || image.width;
  const sh = image.naturalHeight || image.height;
  const canvas = document.createElement('canvas');
  canvas.width = sw + pad * 2;
  canvas.height = sh + pad * 2;
  const ictx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ictx) return canvas;
  ictx.imageSmoothingEnabled = false;
  ictx.drawImage(image, pad, pad);
  const pixels = ictx.getImageData(0, 0, canvas.width, canvas.height);
  const src = new Uint8ClampedArray(pixels.data);
  const w = canvas.width;
  const h = canvas.height;
  const at = (x: number, y: number) => (y * w + x) * 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if ((src[i + 3] ?? 0) > 40) continue;
      let edge = false;
      for (let oy = -pad; oy <= pad && !edge; oy++) {
        for (let ox = -pad; ox <= pad; ox++) {
          if (ox === 0 && oy === 0) continue;
          if (Math.max(Math.abs(ox), Math.abs(oy)) > pad) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if ((src[at(nx, ny) + 3] ?? 0) > 80) {
            edge = true;
            break;
          }
        }
      }
      if (!edge) continue;
      pixels.data[i] = rim[0]!;
      pixels.data[i + 1] = rim[1]!;
      pixels.data[i + 2] = rim[2]!;
      pixels.data[i + 3] = 255;
    }
  }
  ictx.putImageData(pixels, 0, 0);
  rimCache.set(piece, canvas);
  return canvas;
}

function drawPieces(ctx: CanvasRenderingContext2D, opts: DrawOpts): void {
  const { geom, game, flip, time, reduce, anim, hide } = opts;
  const scale = Math.max(1, Math.floor(geom.cell / 34));
  const items: { sq: number; sy: number; x: number; y: number; piece: string; pose: Pose }[] = [];
  for (let sq = 0; sq < 64; sq++) {
    if (sq === hide) continue;
    const piece = game.board[sq];
    if (!piece) continue;
    if (anim && sq === anim.to) continue;
    const { sx, sy } = screenOf(geom, sq, flip);
    const footX = geom.x + sx * geom.cell + geom.cell / 2;
    const footY = geom.y + sy * geom.cell + geom.cell * 0.96;
    const bob = reduce ? 0 : Math.sin(time * 1.6 + sq) > 0.2 ? 1 : 0;
    items.push({
      sq, sy, x: footX, y: footY, piece,
      pose: { ...IDLE_POSE, bob, face: 'calm' },
    });
  }
  if (anim) {
    const piece = game.board[anim.to];
    if (piece) {
      const a = screenOf(geom, anim.from, flip);
      const b = screenOf(geom, anim.to, flip);
      const t = Math.max(0, Math.min(1, anim.t));
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = geom.x + (a.sx + (b.sx - a.sx) * ease) * geom.cell + geom.cell / 2;
      const hop = reduce ? 0 : Math.sin(t * Math.PI) * geom.cell * 0.18;
      const y = geom.y + (a.sy + (b.sy - a.sy) * ease) * geom.cell + geom.cell * 0.96 - hop;
      items.push({
        sq: anim.to,
        sy: a.sy + (b.sy - a.sy) * ease,
        x, y, piece,
        pose: { ...IDLE_POSE, air: hop > 4 ? 4 : 0, face: 'focus', squash: !reduce && t > 0.82 ? 1 : 0 },
      });
    }
  }
  items.sort((a, b) => a.sy - b.sy || a.sq - b.sq);
  for (const item of items) {
    const black = item.piece === item.piece.toLowerCase();
    const tile = pieceImage(item.piece);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (tile) {
      const size = Math.round(geom.cell * 0.92);
      const sprite = outlinedPiece(item.piece, tile);
      ctx.drawImage(sprite, Math.round(item.x - size / 2), Math.round(item.y - size + 2), size, size);
    } else {
      if (item.pose.squash) {
        ctx.translate(item.x, item.y);
        ctx.scale(1.08, 0.9);
        ctx.translate(-item.x, -item.y);
      }
      blitSprite(ctx, item.piece, item.x, item.y, scale, item.pose, black);
    }
    ctx.restore();
  }
}
