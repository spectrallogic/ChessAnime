/**
 * Art pack at assets/gen/manifest.json.
 * Characters are horizontal 128x128 strips facing right.
 * FX strips are drawn with globalCompositeOperation "lighter".
 * Missing images fall back to the built-in sprites.
 */

export interface SheetClip {
  path: string;
  frameW: number;
  frameH: number;
  frames: number;
  fps: number;
  loop: boolean;
  blend?: string;
}

export interface CharacterArt {
  id: string;
  name: string;
  piece: string;
  sheets: Record<string, SheetClip>;
}

export interface BackgroundArt {
  id: string;
  path: string;
  portrait?: string;
  comedic: boolean;
}

export interface BoardArt {
  frame: string;
  w: number;
  h: number;
  squares: { x: number; y: number; size: number };
  light: string;
  dark: string;
}

export interface ArtManifest {
  characters: CharacterArt[];
  backgrounds: BackgroundArt[];
  fx: Record<string, SheetClip>;
  pieces: Record<string, string>;
  board: BoardArt | null;
}

interface LoadedClip {
  clip: SheetClip;
  image: HTMLImageElement;
}

const characters = new Map<string, Map<string, LoadedClip>>();
const backgrounds = new Map<string, { land: HTMLImageElement | null; portrait: HTMLImageElement | null; comedic: boolean }>();
const fx = new Map<string, LoadedClip>();
const pieces = new Map<string, HTMLImageElement>();
let board: { art: BoardArt; frame: HTMLImageElement | null; light: HTMLImageElement | null; dark: CanvasImageSource | null } | null = null;
let ready: Promise<boolean> = Promise.resolve(false);

export function whenArtReady(): Promise<boolean> {
  return ready;
}

export function clipFor(piece: string, anim: string): LoadedClip | null {
  const pack = characters.get(piece) ?? characters.get(piece.toLowerCase());
  if (!pack) return null;
  return pack.get(anim) ?? pack.get('idle') ?? null;
}

export function backdropFor(id: string, portrait: boolean): HTMLImageElement | null {
  const row = backgrounds.get(id);
  if (!row) return null;
  if (portrait && row.portrait) return row.portrait;
  return row.land ?? row.portrait;
}

export function comedicBackdrop(portrait: boolean, pick: number): HTMLImageElement | null {
  const rows = [...backgrounds.values()].filter((row) => row.comedic);
  const row = rows[pick % Math.max(1, rows.length)];
  if (!row) return null;
  if (portrait && row.portrait) return row.portrait;
  return row.land ?? row.portrait;
}

export function pieceImage(piece: string): HTMLImageElement | null {
  const side = piece === piece.toUpperCase() ? 'w' : 'b';
  return pieces.get(`${side}${piece.toUpperCase()}`) ?? null;
}

export function boardArt(): typeof board {
  return board;
}

export function fxClip(name: string): LoadedClip | null {
  return fx.get(name) ?? null;
}

export function normalizeManifest(raw: unknown): ArtManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as { characters?: unknown; backgrounds?: unknown; fx?: unknown; pieces?: unknown; board?: unknown };
  if (!Array.isArray(src.characters)) return null;
  const charactersOut: CharacterArt[] = [];
  for (const item of src.characters) {
    const who = normalizeCharacter(item);
    if (who) charactersOut.push(who);
  }
  if (!charactersOut.length) return null;
  const backgroundsOut: BackgroundArt[] = [];
  if (Array.isArray(src.backgrounds)) {
    for (const item of src.backgrounds) {
      const bg = normalizeBackground(item);
      if (bg) backgroundsOut.push(bg);
    }
  }
  const fxOut: Record<string, SheetClip> = {};
  if (src.fx && typeof src.fx === 'object') {
    for (const [name, value] of Object.entries(src.fx as Record<string, unknown>)) {
      const clip = normalizeSheet(value);
      if (clip) fxOut[name] = clip;
    }
  }
  const piecesOut: Record<string, string> = {};
  if (src.pieces && typeof src.pieces === 'object') {
    for (const [key, value] of Object.entries(src.pieces as Record<string, unknown>)) {
      const path = sheetPath(value);
      if (path) piecesOut[key] = path;
    }
  }
  return {
    characters: charactersOut,
    backgrounds: backgroundsOut,
    fx: fxOut,
    pieces: piecesOut,
    board: normalizeBoard(src.board),
  };
}

function normalizeCharacter(value: unknown): CharacterArt | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as { id?: unknown; name?: unknown; piece?: unknown; sheets?: unknown };
  if (typeof row.piece !== 'string' || !row.sheets || typeof row.sheets !== 'object') return null;
  const sheets: Record<string, SheetClip> = {};
  for (const [name, clip] of Object.entries(row.sheets as Record<string, unknown>)) {
    const parsed = normalizeSheet(clip);
    if (parsed) sheets[name] = parsed;
  }
  if (!sheets.idle) return null;
  return {
    id: typeof row.id === 'string' ? row.id : row.piece,
    name: typeof row.name === 'string' ? row.name : row.piece,
    piece: row.piece,
    sheets,
  };
}

function normalizeSheet(value: unknown): SheetClip | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as { path?: unknown; frameW?: unknown; frameH?: unknown; frames?: unknown; fps?: unknown; loop?: unknown; blend?: unknown };
  if (typeof row.path !== 'string') return null;
  const frameW = num(row.frameW);
  const frameH = num(row.frameH);
  const frames = num(row.frames);
  if (frameW < 1 || frameH < 1 || frames < 1) return null;
  return {
    path: row.path,
    frameW,
    frameH,
    frames,
    fps: num(row.fps) || 8,
    loop: row.loop !== false,
    blend: typeof row.blend === 'string' ? row.blend : undefined,
  };
}

function normalizeBackground(value: unknown): BackgroundArt | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as { id?: unknown; path?: unknown; portrait?: unknown; comedic?: unknown };
  if (typeof row.id !== 'string' || typeof row.path !== 'string') return null;
  let portrait: string | undefined;
  if (row.portrait && typeof row.portrait === 'object' && typeof (row.portrait as { path?: unknown }).path === 'string') {
    portrait = (row.portrait as { path: string }).path;
  }
  return { id: row.id, path: row.path, portrait, comedic: row.comedic === true };
}

function normalizeBoard(value: unknown): BoardArt | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as {
    w?: unknown; h?: unknown;
    squares?: { x?: unknown; y?: unknown; size?: unknown };
    frame?: { path?: unknown };
    tiles?: { light?: unknown; dark?: unknown };
  };
  const frame = row.frame && typeof row.frame.path === 'string' ? row.frame.path : '';
  const light = typeof row.tiles?.light === 'string' ? row.tiles.light : '';
  const dark = typeof row.tiles?.dark === 'string' ? row.tiles.dark : '';
  if (!frame || !light || !dark) return null;
  return {
    frame,
    w: num(row.w) || 706,
    h: num(row.h) || 740,
    squares: { x: num(row.squares?.x) || 92, y: num(row.squares?.y) || 127, size: num(row.squares?.size) || 64 },
    light,
    dark,
  };
}

function sheetPath(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null;
  const path = (value as { path?: unknown }).path;
  return typeof path === 'string' ? path : null;
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function loadArtPack(url?: string): Promise<boolean> {
  ready = load(url);
  return ready;
}

async function load(url?: string): Promise<boolean> {
  const base = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : '/';
  const manifestUrl = url ?? `${base}assets/gen/manifest.json`;
  let raw: unknown;
  try {
    const res = await fetch(manifestUrl);
    if (!res.ok) return false;
    raw = await res.json();
  } catch {
    return false;
  }
  const manifest = normalizeManifest(raw);
  if (!manifest) return false;
  const root = manifestUrl.slice(0, manifestUrl.lastIndexOf('/') + 1);
  const jobs: Promise<void>[] = [];
  const srcOf = (path: string) => joinUrl(root, path);
  for (const who of manifest.characters) {
    const anims = new Map<string, LoadedClip>();
    characters.set(who.piece, anims);
    characters.set(who.id.toLowerCase(), anims);
    for (const [name, clip] of Object.entries(who.sheets)) {
      jobs.push(loadImage(srcOf(clip.path)).then((image) => {
        if (image) anims.set(name, { clip, image });
      }));
    }
  }
  for (const bg of manifest.backgrounds) {
    const row = { land: null as HTMLImageElement | null, portrait: null as HTMLImageElement | null, comedic: bg.comedic };
    backgrounds.set(bg.id, row);
    jobs.push(loadImage(srcOf(bg.path)).then((image) => { row.land = image; }));
    if (bg.portrait) jobs.push(loadImage(srcOf(bg.portrait)).then((image) => { row.portrait = image; }));
  }
  for (const [name, clip] of Object.entries(manifest.fx)) {
    jobs.push(loadImage(srcOf(clip.path)).then((image) => {
      if (image) fx.set(name, { clip, image });
    }));
  }
  for (const [key, path] of Object.entries(manifest.pieces)) {
    jobs.push(loadImage(srcOf(path)).then((image) => {
      if (image) pieces.set(key, image);
    }));
  }
  if (manifest.board) {
    const art = manifest.board;
    const slot = { art, frame: null as HTMLImageElement | null, light: null as HTMLImageElement | null, dark: null as CanvasImageSource | null };
    board = slot;
    jobs.push(loadImage(srcOf(art.frame)).then((image) => { slot.frame = image; }));
    jobs.push(loadImage(srcOf(art.light)).then((image) => { slot.light = image; }));
    jobs.push(loadImage(srcOf(art.dark)).then((image) => { slot.dark = image ? bakeWarmTile(image) : null; }));
  }
  await Promise.all(jobs);
  return characters.size > 0;
}

/**
 * Lift a near-black indigo square into a warm rosewood so black pieces stay readable.
 * Keeps the texture's variation. Operates on RGBA bytes in place.
 */
export function warmDarkPixels(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 0;
    if (a === 0) continue;
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const y = 0.3 * r + 0.5 * g + 0.2 * b;
    const t = Math.min(1, y / 160);
    const lift = 82 + t * 88;
    const vary = (y - 38) * 0.28;
    const base = Math.min(156, lift + vary);
    data[i] = clampByte(base * 1.08 + 10);
    data[i + 1] = clampByte(base * 0.62 + 6);
    data[i + 2] = clampByte(base * 0.52 + 2);
  }
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function bakeWarmTile(image: HTMLImageElement): CanvasImageSource {
  if (typeof document === 'undefined') return image;
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width < 1 || canvas.height < 1) return image;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  warmDarkPixels(pixels.data);
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

function joinUrl(root: string, path: string): string {
  if (/^https?:\/\//.test(root)) return new URL(path, root).toString();
  return `${root}${path.replace(/^\//, '')}`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 0 ? image : null);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export function drawStrip(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  clip: SheetClip,
  local: number,
  x: number,
  y: number,
  height: number,
  flip: boolean,
  hold: boolean,
): void {
  const frame = frameIndex(clip, local, hold);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const dh = height;
  const dw = height * (clip.frameW / clip.frameH);
  const foot = 2 * (dh / clip.frameH);
  ctx.drawImage(image, frame * clip.frameW, 0, clip.frameW, clip.frameH, -dw / 2, -dh + foot, dw, dh);
  ctx.restore();
}

export function frameIndex(clip: SheetClip, local: number, hold: boolean): number {
  if (hold) return Math.min(2, clip.frames - 1);
  const index = Math.floor(Math.max(0, local) * clip.fps);
  if (clip.loop) return index % clip.frames;
  return Math.min(index, clip.frames - 1);
}

export function coverImage(ctx: CanvasRenderingContext2D, image: CanvasImageSource, w: number, h: number): void {
  const iw = imageWidth(image);
  const ih = imageHeight(image);
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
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
