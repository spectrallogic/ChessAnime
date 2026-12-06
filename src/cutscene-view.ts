import type { Cutscene } from './cutscenes';
import { characterByPiece } from './roster';
import { blitSprite, IDLE_POSE, type Pose } from './sprites';
import { allowImpact } from './safety';

const SPEAKER_PIECE: Record<string, string> = {
  pawn: 'P', knight: 'N', bishop: 'B', rook: 'R', queen: 'Q', king: 'K',
  white: 'K', black: 'k', narrator: 'Q',
};

export interface CutPlay {
  scene: Cutscene;
  index: number;
  t0: number;
  panelMs: number;
  lastImpact: number;
  whitePiece: string;
  blackPiece: string;
}

export function startCut(scene: Cutscene, now: number, whitePiece = 'K', blackPiece = 'k'): CutPlay {
  return { scene, index: 0, t0: now, panelMs: 2400, lastImpact: 0, whitePiece, blackPiece };
}

export function drawCutscene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  play: CutPlay,
  now: number,
  reduce: boolean,
): { done: boolean; advanced: boolean } {
  const u = (now - play.t0) / play.panelMs;
  const panel = play.scene.panels[play.index];
  if (!panel) return { done: true, advanced: false };
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 14, 0.72)';
  ctx.fillRect(0, 0, w, h);
  const side = w >= 980 ? 312 : 0;
  const pad = Math.min(28, w * 0.03);
  const pw = w - pad * 2 - side;
  const ph = h - pad * 2;
  ctx.fillStyle = '#1a1020';
  ctx.fillRect(pad, pad, pw, ph);
  ctx.strokeStyle = '#f0d090';
  ctx.lineWidth = 4;
  ctx.strokeRect(pad + 6, pad + 6, pw - 12, ph - 12);
  // halftone, static
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = pad + 16; y < pad + ph - 16; y += 8) {
    for (let x = pad + 16; x < pad + pw - 16; x += 8) ctx.fillRect(x, y, 2, 2);
  }
  if (!reduce && panel.effect === 'lines') {
    ctx.strokeStyle = 'rgba(40, 16, 28, 0.45)';
    ctx.lineWidth = 2;
    const cx = pad + pw / 2;
    const cy = pad + ph * 0.42;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 20);
      ctx.lineTo(cx + Math.cos(a) * (pw * 0.35), cy + Math.sin(a) * (ph * 0.22));
      ctx.stroke();
    }
  }
  const zoom = !reduce && panel.effect === 'zoom' ? 1 + Math.min(0.06, u * 0.06) : 1;
  ctx.save();
  ctx.translate(pad + pw / 2, pad + ph * 0.42);
  ctx.scale(zoom, zoom);
  const left = play.whitePiece;
  const right = play.blackPiece;
  const speakerPiece = pieceFor(panel.speaker, left, right);
  const face: Pose['face'] = panel.effect === 'heart' ? 'smile' : panel.effect === 'sweat' ? 'oops' : panel.effect === 'impact' ? 'shout' : 'calm';
  blitSprite(ctx, left, -pw * 0.22, 40, 4, { ...IDLE_POSE, face: speakerPiece === left ? face : 'calm' }, false);
  blitSprite(ctx, right, pw * 0.22, 40, 4, { ...IDLE_POSE, face: speakerPiece === right ? face : 'calm' }, true);
  ctx.restore();

  if (panel.effect === 'impact' || panel.effect === 'sparkle') {
    const ok = allowImpact({ reduce, now, last: play.lastImpact, area: 0.03 });
    if (ok && play.lastImpact < play.t0) {
      play.lastImpact = now;
    }
    if (!reduce && play.lastImpact >= play.t0) {
      ctx.fillStyle = '#ffe7a8';
      ctx.fillRect(pad + pw / 2 - 3, pad + ph * 0.36, 6, 18);
      ctx.fillRect(pad + pw / 2 - 9, pad + ph * 0.36 + 6, 18, 6);
    }
  }

  const boxY = pad + ph - 118;
  ctx.fillStyle = '#140c18';
  ctx.fillRect(pad + 18, boxY, pw - 36, 96);
  ctx.strokeStyle = '#e7c27a';
  ctx.strokeRect(pad + 18, boxY, pw - 36, 96);
  ctx.fillStyle = '#f0d090';
  ctx.font = '700 14px Outfit, ui-rounded, sans-serif';
  ctx.textAlign = 'left';
  const who = speakerName(panel.speaker, left, right);
  ctx.fillText(who, pad + 32, boxY + 22);
  ctx.fillStyle = '#fff6ea';
  ctx.font = '18px Outfit, ui-rounded, sans-serif';
  wrap(ctx, panel.line, pad + 32, boxY + 48, pw - 72, 22);
  ctx.fillStyle = '#f0d090';
  ctx.font = '700 18px Outfit, ui-rounded, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(panel.caption, pad + pw / 2, pad + 36);
  ctx.restore();
  const advanced = u >= 1;
  return { done: false, advanced };
}

function pieceFor(speaker: string, whitePiece: string, blackPiece: string): string {
  if (speaker === 'white') return whitePiece;
  if (speaker === 'black') return blackPiece;
  return SPEAKER_PIECE[speaker] ?? 'Q';
}

function speakerName(speaker: string, whitePiece: string, blackPiece: string): string {
  if (speaker === 'narrator') return 'Narrator';
  if (speaker === 'white') return characterByPiece(whitePiece).name;
  if (speaker === 'black') return characterByPiece(blackPiece).name;
  const mapped = SPEAKER_PIECE[speaker];
  if (!mapped) return speaker;
  return characterByPiece(mapped).name;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number): void {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > max && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lh;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
}
