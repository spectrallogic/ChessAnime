import type { ArenaId } from './roster';
import { characterByPiece } from './roster';
import { drawArena } from './arenas';
import { backdropFor, comedicBackdrop, coverImage } from './artpack';
import { drawActor } from './anim';
import { beatsFor, cameraAt, durationOf, sampleActor, type Beat } from './choreo';
import type { Cutscene } from './cutscenes';
import { drawFlash, drawParticles, drawSpeedLines, makePool, spawnBurst, stepParticles, type Particle } from './fx';

const SPEAKER_PIECE: Record<string, string> = {
  pawn: 'P', knight: 'N', bishop: 'B', rook: 'R', queen: 'Q', king: 'K',
  white: 'K', black: 'k', narrator: 'Q',
};

export interface CutPlay {
  scene: Cutscene;
  t0: number;
  whitePiece: string;
  blackPiece: string;
  pool: Particle[];
  spawned: boolean[];
  lastNow: number;
}

export function startCut(scene: Cutscene, now: number, whitePiece = 'K', blackPiece = 'k'): CutPlay {
  const beats = beatsFor(scene);
  return {
    scene,
    t0: now,
    whitePiece,
    blackPiece,
    pool: makePool(),
    spawned: beats.map(() => false),
    lastNow: now,
  };
}

export function drawCutscene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  play: CutPlay,
  now: number,
  reduce: boolean,
  arena: ArenaId = 'shrine',
): { done: boolean; advanced: boolean } {
  const beats = beatsFor(play.scene);
  const elapsed = Math.max(0, (now - play.t0) / 1000);
  const dt = Math.min(0.05, Math.max(0, (now - play.lastNow) / 1000));
  play.lastNow = now;
  const end = durationOf(beats);
  const cam = cameraAt(beats, elapsed);
  spawnFor(play, beats, elapsed, w, h, reduce);
  stepParticles(play.pool, dt);

  const zoom = reduce ? 1 : Math.min(1.12, cam.zoom + cam.punch);
  const shake = reduce ? 0 : cam.shake;
  const floorY = h * 0.72;
  const height = Math.max(120, Math.min(h * 0.46, w * 0.42));
  const left = sampleActor(beats, 0, elapsed);
  const right = sampleActor(beats, 1, elapsed);
  const portrait = h > w;

  ctx.save();
  ctx.fillStyle = '#14102a';
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  if (!reduce && shake > 0) {
    ctx.translate(Math.sin(now * 0.05) * shake, Math.cos(now * 0.04) * shake * 0.6);
  }
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h / 2);
  paintBackdrop(ctx, w, h, arena, portrait, play.scene.humor, play.scene.id, now, reduce);
  if (!reduce && cam.lines) drawSpeedLines(ctx, w, h, elapsed, 0.35);
  const margin = (height * 0.46) / w;
  const clampX = (x: number) => Math.min(1 - margin, Math.max(margin, x));
  const lx = clampX(left.x) * w;
  const rx = clampX(right.x) * w;
  const ly = floorY - left.hop * h * 0.22;
  const ry = floorY - right.hop * h * 0.22;
  const squash = (value: number) => (reduce ? 0 : value);
  if (ly <= ry) {
    drawActor(ctx, play.whitePiece, lx, ly, height, left.act, left.local, lx > rx, squash(left.squash), left.hold);
    drawActor(ctx, play.blackPiece, rx, ry, height, right.act, right.local, rx > lx, squash(right.squash), right.hold);
  } else {
    drawActor(ctx, play.blackPiece, rx, ry, height, right.act, right.local, rx > lx, squash(right.squash), right.hold);
    drawActor(ctx, play.whitePiece, lx, ly, height, left.act, left.local, lx > rx, squash(left.squash), left.hold);
  }
  if (!reduce) drawParticles(ctx, play.pool);
  ctx.restore();

  if (!reduce) drawFlash(ctx, w, h, cam.flash);
  const panel = panelAt(play, beats, elapsed);
  caption(ctx, w, h, play, panel);
  const done = elapsed >= end;
  return { done, advanced: done };
}

const ARENA_BG: Record<string, string> = {
  shrine: 'shrine',
  nave: 'cathedral',
  dojo: 'dojo',
  abyss: 'abyss',
  bamboo: 'bamboo',
};

function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  arena: ArenaId,
  portrait: boolean,
  humor: boolean,
  id: string,
  now: number,
  reduce: boolean,
): void {
  let pick = 0;
  for (let i = 0; i < id.length; i++) pick = (pick + id.charCodeAt(i)) % 97;
  const image = humor ? comedicBackdrop(portrait, pick) : backdropFor(ARENA_BG[arena] ?? 'shrine', portrait);
  if (image) {
    coverImage(ctx, image, w, h);
    return;
  }
  drawArena(ctx, w, h, arena, now / 1000, reduce);
}

function spawnFor(play: CutPlay, beats: Beat[], elapsed: number, w: number, h: number, reduce: boolean): void {
  if (reduce) return;
  const floorY = h * 0.72;
  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i]!;
    if (play.spawned[i]) continue;
    if (elapsed < beat.t || elapsed > beat.t + 0.08) continue;
    play.spawned[i] = true;
    const x = ((beat.x0 + beat.x1) / 2) * w;
    const y = floorY - h * 0.22;
    if (beat.spark) spawnBurst(play.pool, 'spark', x, y, beat.spark);
    if (beat.dust) spawnBurst(play.pool, 'dust', x, floorY, beat.dust);
    if (beat.petal) spawnBurst(play.pool, 'petal', x, y - 20, beat.petal);
    if (beat.slash) spawnBurst(play.pool, 'slash', x, y, beat.slash);
  }
}

function panelAt(play: CutPlay, beats: Beat[], elapsed: number): number {
  let panel = 0;
  for (const beat of beats) {
    if (elapsed + 0.001 >= beat.t) panel = Math.max(panel, beat.panel);
  }
  return Math.min(panel, play.scene.panels.length - 1);
}

function caption(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  play: CutPlay,
  index: number,
): void {
  const panel = play.scene.panels[index];
  if (!panel) return;
  const boxH = Math.min(112, h * 0.2);
  const y = h - boxH - 62;
  const x = Math.max(10, w * 0.03);
  const bw = w - x * 2;
  ctx.fillStyle = 'rgba(12, 8, 18, 0.88)';
  ctx.fillRect(x, y, bw, boxH);
  ctx.strokeStyle = '#e7c27a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, bw, boxH);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f0d090';
  ctx.font = '700 15px Outfit, ui-rounded, sans-serif';
  ctx.fillText(speakerName(panel.speaker, play.whitePiece, play.blackPiece), x + 14, y + 24);
  ctx.fillStyle = '#fff6ea';
  ctx.font = '18px Outfit, ui-rounded, sans-serif';
  wrap(ctx, panel.line, x + 14, y + 50, bw - 28, 22);
  ctx.fillStyle = '#ffe7a8';
  ctx.font = '700 16px Outfit, ui-rounded, sans-serif';
  ctx.textAlign = 'center';
  wrapCentered(ctx, panel.caption, w / 2, Math.max(28, h * 0.055), w - 36, 20);
}

function speakerName(speaker: string, whitePiece: string, blackPiece: string): string {
  if (speaker === 'narrator') return 'Narrator';
  if (speaker === 'white') return characterByPiece(whitePiece).name;
  if (speaker === 'black') return characterByPiece(blackPiece).name;
  const mapped = SPEAKER_PIECE[speaker];
  if (!mapped) return speaker;
  return characterByPiece(mapped).name;
}

function wrapCentered(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number): void {
  const lines = breakLines(ctx, text, max).slice(0, 2);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lh));
}

function breakLines(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > max && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number): void {
  const lines = breakLines(ctx, text, max).slice(0, 3);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lh));
}
