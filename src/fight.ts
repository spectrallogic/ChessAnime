import type { FightKind, FightStyle } from './roster';
import { characterByPiece } from './roster';
import { blitSprite, type Pose, IDLE_POSE } from './sprites';
import { allowImpact } from './safety';

export interface FightPlay {
  attacker: string;
  defender: string;
  style: FightStyle;
  t0: number;
  duration: number;
  impactAt: number;
}

export function startFight(attacker: string, defender: string, rng: () => number, now: number): FightPlay {
  const who = characterByPiece(attacker);
  const style = who.styles[Math.floor(rng() * who.styles.length)] ?? who.styles[0]!;
  return { attacker, defender, style, t0: now, duration: 2400, impactAt: -1 };
}

function poseFor(kind: FightKind, u: number, role: 'a' | 'd'): Pose {
  const base: Pose = { ...IDLE_POSE, face: 'focus' };
  if (role === 'd' && u > 0.72) return { ...base, face: 'oops', crouch: 4, weapon: 3, lean: 2 };
  if (kind === 'rush') {
    if (role === 'a') {
      return {
        ...base,
        face: u > 0.15 && u < 0.62 ? 'shout' : 'focus',
        lean: u < 0.2 ? -2 : 2,
        arm: u > 0.2 && u < 0.6 ? -6 : 0,
        weapon: u > 0.55 ? 3 : 2,
        leg: Math.sin(u * 18) > 0 ? 2 : -2,
      };
    }
    return { ...base, face: u > 0.3 ? 'oops' : 'focus', lean: -1, weapon: 1 };
  }
  if (kind === 'arc') {
    if (role === 'a') return { ...base, face: 'shout', weapon: u < 0.45 ? 1 : 3, arm: u < 0.45 ? -8 : 4, lean: 1 };
    return { ...base, face: 'focus', weapon: 1, lean: -2 };
  }
  if (kind === 'leap') {
    if (role === 'a') return { ...base, face: 'shout', air: u < 0.7 ? 6 : 0, weapon: u < 0.55 ? 1 : 3, squash: u > 0.72 ? 1 : 0 };
    return { ...base, face: u > 0.6 ? 'oops' : 'calm', crouch: u > 0.6 ? 2 : 0 };
  }
  // gag
  if (role === 'a') {
    return {
      ...base,
      face: u < 0.35 ? 'oops' : 'smile',
      weapon: u > 0.3 ? 4 : 0,
      lean: u < 0.25 ? 3 : 0,
      arm: 2,
    };
  }
  return { ...base, face: u > 0.4 ? 'wink' : 'calm', lean: -1 };
}

export function drawFight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fight: FightPlay,
  now: number,
  reduce: boolean,
): { done: boolean; impacted: boolean } {
  const u = Math.max(0, Math.min(1, (now - fight.t0) / fight.duration));
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 14, 0.78)';
  ctx.fillRect(0, 0, w, h);
  const stageX = w * 0.08;
  const stageW = Math.min(w * 0.62, 760);
  const stageY = h * 0.16;
  const stageH = h * 0.68;
  ctx.fillStyle = '#241428';
  ctx.fillRect(stageX, stageY, stageW, stageH);
  ctx.strokeStyle = '#f0d090';
  ctx.lineWidth = 4;
  ctx.strokeRect(stageX + 8, stageY + 8, stageW - 16, stageH - 16);
  const floorY = stageY + stageH * 0.78;
  ctx.fillStyle = '#3a2848';
  ctx.fillRect(stageX + 24, floorY, stageW - 48, 14);
  ctx.fillStyle = '#f0d090';
  ctx.fillRect(stageX + 24, floorY, stageW - 48, 3);
  const scale = Math.max(3, Math.floor(Math.min(stageW, stageH) / 150));
  const ax = stageX + stageW * (0.32 + Math.min(0.06, u * 0.08));
  const dx = stageX + stageW * (0.7 - Math.min(0.04, u * 0.05));
  const ay = floorY - (fight.style.kind === 'leap' && u < 0.7 && u > 0.15 ? Math.sin(((u - 0.15) / 0.55) * Math.PI) * 60 : 0);
  blitSprite(ctx, fight.attacker, ax, ay, scale, poseFor(fight.style.kind, u, 'a'), false);
  blitSprite(ctx, fight.defender, dx, floorY, scale, poseFor(fight.style.kind, u, 'd'), true);

  let impacted = false;
  const hits = fight.style.kind === 'rush' ? [0.28, 0.46] : fight.style.kind === 'gag' ? [0.62] : [0.58];
  for (const hit of hits) {
    if (u >= hit && fight.impactAt < hit) {
      const ok = allowImpact({ reduce, now, last: fight.impactAt < 0 ? 0 : fight.t0 + fight.impactAt * fight.duration, area: 0.04 });
      fight.impactAt = hit;
      if (ok) {
        impacted = true;
        star(ctx, (ax + dx) / 2, floorY - scale * 40, reduce);
      }
    }
  }
  if (!reduce && (fight.style.kind === 'rush' || fight.style.kind === 'arc') && u > 0.25 && u < 0.7) {
    ctx.strokeStyle = 'rgba(40, 16, 32, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = floorY - 70 - i * 12;
      ctx.beginPath();
      ctx.moveTo(stageX + 28, y);
      ctx.lineTo(stageX + stageW * 0.28, y + 6);
      ctx.stroke();
    }
  }
  if (!reduce && u > 0.72) {
    star(ctx, dx - 20, floorY - 36, true);
  }
  ctx.fillStyle = '#fff6e4';
  ctx.font = '700 22px Outfit, ui-rounded, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(u < 0.72 ? fight.style.shout : fight.style.ko, stageX + stageW / 2, stageY + 42);
  ctx.font = '16px Outfit, ui-rounded, sans-serif';
  ctx.fillStyle = '#f0d090';
  ctx.fillText(fight.style.name, stageX + stageW / 2, stageY + 68);
  ctx.restore();
  return { done: u >= 1, impacted };
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, quiet: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = quiet ? '#ffe7a8' : '#fff6d0';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2, -10, 4, 20);
  }
  ctx.restore();
}
