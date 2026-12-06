import type { ArenaId, FightStyle } from './roster';
import { characterByPiece } from './roster';
import { drawArena } from './arenas';
import { backgroundFor } from './artpack';
import { drawActor, type AnimName } from './anim';
import { fightScript, type FightBeat } from './choreo';
import { drawFlash, drawParticles, drawSpeedLines, makePool, spawnBurst, stepParticles, type Particle } from './fx';

export interface FightPlay {
  attacker: string;
  defender: string;
  style: FightStyle;
  script: FightBeat[];
  t0: number;
  duration: number;
  pool: Particle[];
  spawned: boolean[];
  lastNow: number;
  hitMark: number;
}

export function startFight(attacker: string, defender: string, rng: () => number, now: number): FightPlay {
  const who = characterByPiece(attacker);
  const style = who.styles[Math.floor(rng() * who.styles.length)] ?? who.styles[0]!;
  const script = fightScript(attacker, style.kind);
  return {
    attacker,
    defender,
    style,
    script,
    t0: now,
    duration: 2800,
    pool: makePool(),
    spawned: script.map(() => false),
    lastNow: now,
    hitMark: -1,
  };
}

export function drawFight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fight: FightPlay,
  now: number,
  reduce: boolean,
  arena: ArenaId = 'shrine',
): { done: boolean; impacted: boolean } {
  const u = Math.max(0, Math.min(1, (now - fight.t0) / fight.duration));
  const dt = Math.min(0.05, Math.max(0, (now - fight.lastNow) / 1000));
  fight.lastNow = now;
  const cam = camera(fight.script, u);
  const floorY = h * 0.66;
  const scale = Math.max(3, Math.min(6, Math.floor(w / 100)));
  spawnFor(fight, u, w, floorY, h, reduce);
  stepParticles(fight.pool, dt);

  ctx.save();
  ctx.fillStyle = '#14102a';
  ctx.fillRect(0, 0, w, h);
  const zoom = reduce ? 1 : cam.zoom + cam.punch;
  ctx.translate(w / 2, floorY);
  if (!reduce && cam.shake > 0) ctx.translate(Math.sin(now * 0.055) * cam.shake, Math.cos(now * 0.045) * cam.shake * 0.55);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -floorY);
  const bg = backgroundFor(arena);
  if (bg) ctx.drawImage(bg, 0, 0, w, h);
  else drawArena(ctx, w, h, arena, now / 1000, reduce);
  if (!reduce && cam.lines) drawSpeedLines(ctx, w, h, u * 2, 0.5);
  ctx.fillStyle = 'rgba(20, 12, 24, 0.28)';
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.fillStyle = '#f0d090';
  ctx.fillRect(0, floorY, w, 3);

  const a = sample(fight.script, u, 'a');
  const d = sample(fight.script, u, 'd');
  const margin = (scale * 30) / w;
  const clampX = (x: number) => Math.min(1 - margin, Math.max(margin, x));
  const ax = clampX(a.x) * w;
  const dx = clampX(d.x) * w;
  const ay = floorY - a.hop * h * 0.36;
  const dy = floorY - d.hop * h * 0.36;
  const squash = (value: number) => (reduce ? 0 : value);
  drawActor(ctx, fight.defender, dx, dy, scale, d.act, d.local * fight.duration / 1000, dx < ax, squash(d.squash), d.hold);
  drawActor(ctx, fight.attacker, ax, ay, scale, a.act, a.local * fight.duration / 1000, ax > dx, squash(a.squash), a.hold);
  if (!reduce) drawParticles(ctx, fight.pool);
  ctx.restore();
  if (!reduce) drawFlash(ctx, w, h, cam.flash);

  let impacted = false;
  for (let i = 0; i < fight.script.length; i++) {
    const beat = fight.script[i]!;
    if (u >= beat.t && fight.hitMark < beat.t && (beat.actD === 'hit' || beat.hitstop > 0)) {
      fight.hitMark = beat.t;
      impacted = true;
    }
  }

  ctx.fillStyle = '#fff6e4';
  ctx.font = '700 22px Outfit, ui-rounded, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(u < 0.72 ? fight.style.shout : fight.style.ko, w / 2, Math.max(36, h * 0.08));
  ctx.font = '16px Outfit, ui-rounded, sans-serif';
  ctx.fillStyle = '#f0d090';
  ctx.fillText(fight.style.name, w / 2, Math.max(58, h * 0.08 + 26));
  return { done: u >= 1, impacted };
}

function sample(script: FightBeat[], u: number, role: 'a' | 'd'): {
  x: number; hop: number; act: AnimName; local: number; squash: number; hold: boolean;
} {
  let beat: FightBeat | null = null;
  for (const item of script) {
    if (u + 0.0001 < item.t) continue;
    if (!beat || item.t >= beat.t) beat = item;
  }
  if (!beat) return { x: role === 'a' ? 0.2 : 0.8, hop: 0, act: 'idle', local: 0, squash: 0, hold: false };
  const local = Math.max(0, u - beat.t);
  const span = Math.max(0.001, beat.dur);
  let t = Math.max(0, Math.min(1, local / span));
  const hold = beat.hitstop > 0 && local < beat.hitstop && (role === 'a' ? beat.actA === 'attack' : beat.actD === 'hit');
  if (hold) t = 0.4;
  const e = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
  const x0 = role === 'a' ? beat.ax0 : beat.dx0;
  const x1 = role === 'a' ? beat.ax1 : beat.dx1;
  const hop = (role === 'a' ? beat.hopA : beat.hopD) * Math.sin(Math.PI * t);
  return {
    x: x0 + (x1 - x0) * e,
    hop,
    act: role === 'a' ? beat.actA : beat.actD,
    local,
    squash: role === 'a' ? beat.squashA : beat.squashD,
    hold,
  };
}

function camera(script: FightBeat[], u: number): { zoom: number; shake: number; punch: number; flash: number; lines: boolean } {
  let zoom = 1;
  let shake = 0;
  let punch = 0;
  let flash = 0;
  let lines = false;
  for (const beat of script) {
    if (u < beat.t || u > beat.t + beat.dur) continue;
    const k = (u - beat.t) / beat.dur;
    zoom = Math.max(zoom, beat.zoom);
    shake = Math.max(shake, beat.shake * (1 - k));
    punch = Math.max(punch, beat.punch * (1 - k));
    if (k < 0.3) flash = Math.max(flash, beat.flash * (1 - k / 0.3));
    if (beat.lines && k < 0.75) lines = true;
  }
  return { zoom, shake, punch, flash, lines };
}

function spawnFor(fight: FightPlay, u: number, w: number, floorY: number, h: number, reduce: boolean): void {
  if (reduce) return;
  for (let i = 0; i < fight.script.length; i++) {
    const beat = fight.script[i]!;
    if (fight.spawned[i]) continue;
    if (u < beat.t || u > beat.t + 0.06) continue;
    fight.spawned[i] = true;
    const x = ((beat.ax1 + beat.dx0) / 2) * w;
    const y = floorY - h * 0.2;
    if (beat.spark) spawnBurst(fight.pool, 'spark', x, y, beat.spark);
    if (beat.dust) spawnBurst(fight.pool, 'dust', x, floorY, beat.dust);
    if (beat.petal) spawnBurst(fight.pool, 'petal', x, y - 16, beat.petal);
    if (beat.slash) spawnBurst(fight.pool, 'slash', x, y, beat.slash);
  }
}
