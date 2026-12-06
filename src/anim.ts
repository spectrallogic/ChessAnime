import { blitSprite, IDLE_POSE, type Pose } from './sprites';
import { clipFor, drawStrip, fxClip } from './artpack';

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

const SHEET_NAME: Record<AnimName, string> = {
  idle: 'idle',
  walk: 'run',
  dash: 'run',
  attack: 'attack',
  hit: 'hit',
  knockback: 'knockback',
  victory: 'victory',
  emote: 'emote',
};

export function drawActor(
  ctx: CanvasRenderingContext2D,
  piece: string,
  x: number,
  y: number,
  height: number,
  act: AnimName,
  local: number,
  flip: boolean,
  squash: number,
  hold: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  if (squash > 0) ctx.scale(1 + squash * 0.18, 1 - squash * 0.22);
  const loaded = clipFor(piece, SHEET_NAME[act]);
  if (loaded) {
    drawStrip(ctx, loaded.image, loaded.clip, local, 0, 0, height, flip, hold);
    ctx.restore();
    if (act === 'attack') drawFx(ctx, 'slash', local, x, y, height, flip, hold);
    else if (act === 'hit') drawFx(ctx, 'impact', local, x, y, height * 0.8, flip, hold);
    return;
  }
  const frames = FRAMES[act];
  const poseFrame = frames[frameIndex(act, local, hold)] ?? frames[0]!;
  blitSprite(ctx, piece, 0, 0, height / 72, poseFrame, flip);
  ctx.restore();
}

export function drawFx(
  ctx: CanvasRenderingContext2D,
  name: string,
  local: number,
  x: number,
  y: number,
  height: number,
  flip: boolean,
  hold: boolean,
): void {
  const loaded = fxClip(name);
  if (!loaded) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const reach = flip ? -height * 0.28 : height * 0.28;
  drawStrip(ctx, loaded.image, loaded.clip, local, x + reach, y, height, flip, hold);
  ctx.restore();
}
