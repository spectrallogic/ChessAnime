/**
 * Optional art drop. A later branch can add `assets/gen/manifest.json`
 * and the sheets it names. Missing files keep the built-in sprites.
 *
 * Manifest shape:
 * {
 *   "characters": {
 *     "aiko": {
 *       "sheet": "aiko.png",
 *       "frameWidth": 48,
 *       "frameHeight": 72,
 *       "animations": {
 *         "idle": { "start": 0, "count": 4, "fps": 8 },
 *         "walk": { "frames": [4, 7], "fps": 10 },
 *         "dash": { "start": 8, "count": 4, "fps": 14 },
 *         "attack": { "start": 12, "count": 4, "fps": 12 },
 *         "hit": { "start": 16, "count": 3, "fps": 10 },
 *         "knockback": { "start": 19, "count": 4, "fps": 10 },
 *         "victory": { "start": 23, "count": 4, "fps": 8 },
 *         "emote": { "start": 27, "count": 4, "fps": 10 }
 *       }
 *     }
 *   },
 *   "backgrounds": [{ "id": "shrine", "src": "shrine.png" }]
 * }
 * Character keys may be the piece letter (`P`) or the lowercase name (`aiko`).
 * Sheet paths are relative to the manifest. `frames` is an inclusive range.
 */

export interface AnimClip {
  start: number;
  count: number;
  fps: number;
}

export interface CharacterArt {
  sheet: string;
  frameWidth: number;
  frameHeight: number;
  columns?: number;
  animations: Record<string, AnimClip>;
}

export interface ArtManifest {
  characters: Record<string, CharacterArt>;
  backgrounds: { id: string; src: string }[];
}

export interface LoadedSheet {
  art: CharacterArt;
  image: CanvasImageSource;
  columns: number;
}

const sheets = new Map<string, LoadedSheet>();
const backgrounds = new Map<string, CanvasImageSource>();

export function sheetFor(keys: string[]): LoadedSheet | null {
  for (const key of keys) {
    const hit = sheets.get(key.toLowerCase());
    if (hit) return hit;
  }
  return null;
}

export function backgroundFor(id: string): CanvasImageSource | null {
  return backgrounds.get(id) ?? null;
}

export function normalizeManifest(raw: unknown): ArtManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as { characters?: unknown; backgrounds?: unknown };
  if (!src.characters || typeof src.characters !== 'object') return null;
  const characters: Record<string, CharacterArt> = {};
  for (const [key, value] of Object.entries(src.characters as Record<string, unknown>)) {
    const art = normalizeCharacter(value);
    if (art) characters[key.toLowerCase()] = art;
  }
  if (!Object.keys(characters).length) return null;
  const backs: { id: string; src: string }[] = [];
  if (Array.isArray(src.backgrounds)) {
    for (const item of src.backgrounds) {
      if (!item || typeof item !== 'object') continue;
      const row = item as { id?: unknown; src?: unknown };
      if (typeof row.id === 'string' && typeof row.src === 'string') backs.push({ id: row.id, src: row.src });
    }
  }
  return { characters, backgrounds: backs };
}

function normalizeCharacter(value: unknown): CharacterArt | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as {
    sheet?: unknown;
    frameWidth?: unknown;
    frameHeight?: unknown;
    frame?: { w?: unknown; h?: unknown };
    columns?: unknown;
    animations?: unknown;
  };
  if (typeof row.sheet !== 'string' || !row.animations || typeof row.animations !== 'object') return null;
  const frameWidth = numberOr(row.frameWidth, numberOr(row.frame?.w, 0));
  const frameHeight = numberOr(row.frameHeight, numberOr(row.frame?.h, 0));
  if (frameWidth < 1 || frameHeight < 1) return null;
  const animations: Record<string, AnimClip> = {};
  for (const [name, clip] of Object.entries(row.animations as Record<string, unknown>)) {
    const parsed = normalizeClip(clip);
    if (parsed) animations[name] = parsed;
  }
  if (!animations.idle && !animations.attack) return null;
  const columns = typeof row.columns === 'number' && row.columns > 0 ? row.columns : undefined;
  return { sheet: row.sheet, frameWidth, frameHeight, columns, animations };
}

function normalizeClip(value: unknown): AnimClip | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as { start?: unknown; count?: unknown; fps?: unknown; frames?: unknown };
  const fps = numberOr(row.fps, 8);
  if (Array.isArray(row.frames) && row.frames.length >= 2) {
    const start = numberOr(row.frames[0], -1);
    const end = numberOr(row.frames[1], -1);
    if (start < 0 || end < start) return null;
    return { start, count: end - start + 1, fps };
  }
  const start = numberOr(row.start, -1);
  const count = numberOr(row.count, 0);
  if (start < 0 || count < 1) return null;
  return { start, count, fps };
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export async function loadArtPack(url?: string): Promise<boolean> {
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
  await Promise.all([
    ...Object.entries(manifest.characters).map(async ([key, art]) => {
      const image = await loadImage(new URL(art.sheet, root).toString());
      if (!image) return;
      const width = imageWidth(image);
      const columns = art.columns ?? Math.max(1, Math.floor(width / art.frameWidth));
      sheets.set(key, { art, image, columns });
    }),
    ...manifest.backgrounds.map(async (bg) => {
      const image = await loadImage(new URL(bg.src, root).toString());
      if (image) backgrounds.set(bg.id, image);
    }),
  ]);
  return sheets.size > 0;
}

function imageWidth(image: CanvasImageSource): number {
  if (image instanceof HTMLImageElement) return image.naturalWidth;
  if (image instanceof HTMLCanvasElement) return image.width;
  return 0;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}
