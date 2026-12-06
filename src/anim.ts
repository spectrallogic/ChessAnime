import { characterByPiece } from './roster';
import { blitSprite, IDLE_POSE, type Pose } from './sprites';
import { sheetFor, type LoadedSheet } from './artpack';

export type AnimName = 'idle' | 'walk' | 'dash' | 'attack' | 'hit' | 'knockback' | 'victory' | 'emote';

export const ANIM_FPS: Record<AnimName, number> = {
  idle: 6,
  walk: 10,
  dash: 14,
  attack: 12,
  hit: 10,
  knockback: 10,
  victory: 8,
  emote: 10,
};

const FRAMES: Record<AnimName, Pose[]> = {
  idle: [
    pose({ bob: 0, face: 'calm' }),
    pose({ bob: 1, face: 'calm', arm: -1 }),
    pose({ bob: 0, face: 'smile' }),
    pose({ bob: 1, face: 'calm', arm: 1 }),
  ],
  walk: [
    pose({ lean: 2, leg: 3, arm: -3, face: 'focus', bob: 0 }),
    pose({ lean: 2, leg: -3, arm: 2, face: 'focus', bob: 1 }),
    pose({ lean: 3, leg: 2, arm: -2, face: 'calm', bob: 0 }),
    pose({ lean: 3, leg: -2, arm: 3, face: 'focus', bob: 1 }),
  ],
  dash: [
    pose({ lean: 5, leg: 4, arm: -5, weapon: 2, face: 'shout', bob: 0 }),
    pose({ lean: 6, leg: -4, arm: 2, weapon: 2, face: 'shout', bob: 1 }),
    pose({ lean: 5, leg: 3, arm: -4, weapon: 2, face: 'focus', bob: 0 }),
    pose({ lean: 6, leg: -3, arm: 3, weapon: 2, face: 'shout', bob: 1 }),
  ],
  attack: [
    pose({ lean: -2, arm: -8, weapon: 1, face: 'focus' }),
    pose({ lean: 4, arm: -1, weapon: 2, face: 'shout' }),
    pose({ lean: 5, arm: 4, weapon: 3, face: 'shout' }),
    pose({ lean: 1, arm: 0, weapon: 2, face: 'focus' }),
  ],
  hit: [
    pose({ lean: -4, crouch: 2, face: 'oops', arm: 3 }),
    pose({ lean: -5, crouch: 1, face: 'shout', arm: 4 }),
    pose({ lean: -3, crouch: 3, face: 'oops' }),
  ],
  knockback: [
    pose({ lean: -5, air: 4, leg: 3, face: 'oops' }),
    pose({ lean: -6, air: 6, leg: -2, face: 'shout' }),
    pose({ lean: -4, air: 2, crouch: 2, face: 'oops' }),
    pose({ lean: -1, crouch: 4, squash: 1, face: 'oops' }),
  ],
  victory: [
    pose({ arm: -7, weapon: 1, face: 'smile', bob: 1 }),
    pose({ arm: -8, weapon: 1, face: 'wink', bob: 0, lean: 1 }),
    pose({ arm: -5, face: 'smile', bob: 1 }),
    pose({ arm: -7, weapon: 1, face: 'smile', bob: 0 }),
  ],
  emote: [
    pose({ lean: 2, face: 'wink', arm: 2 }),
    pose({ lean: -4, face: 'oops', squash: 1, crouch: 2 }),
    pose({ lean: 3, face: 'smile', bob: 1, arm: -3 }),
    pose({ lean: 0, face: 'wink', arm: 3, bob: 1 }),
  ],
};

function pose(partial: Partial<Pose>): Pose {
  return { ...IDLE_POSE, ...partial };
}

export function frameIndex(act: AnimName, local: number, hold: boolean): number {
  const frames = FRAMES[act];
  if (hold) return Math.min(1, frames.length - 1);
  const fps = ANIM_FPS[act];
  const index = Math.floor(Math.max(0, local) * fps) % frames.length;
  return index;
}

export function drawActor(
  ctx: CanvasRenderingContext2D,
  piece: string,
  x: number,
  y: number,
  scale: number,
  act: AnimName,
  local: number,
  flip: boolean,
  squash: number,
  hold: boolean,
): void {
  ctx.save();
  ctx.translate(x | 0, y | 0);
  if (squash > 0) {
    const sx = 1 + squash * 0.22;
    const sy = 1 - squash * 0.28;
    ctx.scale(sx, sy);
  }
  const sheet = sheetFor(lookupKeys(piece));
  const clipName = act;
  if (sheet && drawSheet(ctx, sheet, clipName, local, hold, scale, flip)) {
    ctx.restore();
    return;
  }
  const frames = FRAMES[act];
  const poseFrame = frames[frameIndex(act, local, hold)] ?? frames[0]!;
  blitSprite(ctx, piece, 0, 0, scale, poseFrame, flip);
  ctx.restore();
}

function lookupKeys(piece: string): string[] {
  const who = characterByPiece(piece);
  return [piece, piece.toLowerCase(), who.name.toLowerCase()];
}

function drawSheet(
  ctx: CanvasRenderingContext2D,
  sheet: LoadedSheet,
  act: string,
  local: number,
  hold: boolean,
  scale: number,
  flip: boolean,
): boolean {
  const clip = sheet.art.animations[act] ?? sheet.art.animations.idle;
  if (!clip) return false;
  const frame = hold ? Math.min(1, clip.count - 1) : Math.floor(Math.max(0, local) * clip.fps) % clip.count;
  const index = clip.start + frame;
  const col = index % sheet.columns;
  const row = Math.floor(index / sheet.columns);
  const fw = sheet.art.frameWidth;
  const fh = sheet.art.frameHeight;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(flip ? -1 : 1, 1);
  const dh = 72 * scale;
  const dw = dh * (fw / fh);
  ctx.drawImage(sheet.image, col * fw, row * fh, fw, fh, -dw / 2, -dh, dw, dh);
  return true;
}
