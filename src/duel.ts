/**
 * Move-driven versus duel.
 * A capture, check, castle, or promotion becomes a short Street-Fighter-style scene
 * about those exact pieces. Quiet moves do not open a scene.
 */

import { drawArena } from './arenas';
import { backdropFor, coverImage } from './artpack';
import { cutsceneDue, type Frequency } from './cutscenes';
import { drawFlash, drawParticles, drawSpeedLines, makePool, spawnBurst, stepParticles, type Particle } from './fx';
import { drawFighter, fighterBackdrop, type FighterBackground, type FighterPose } from './fighters';
import { characterByPiece, type ArenaId } from './roster';

export type DuelKind = 'capture' | 'promo' | 'castle' | 'check';

export interface MoveFacts {
  san: string;
  fromSq: string;
  toSq: string;
  /** Piece that moved, before promotion. */
  mover: string;
  defender: string | null;
  /** Piece standing on the square after a promotion. */
  become: string | null;
  enPassant: boolean;
  castle: 'K' | 'Q' | null;
  check: boolean;
  mate: boolean;
}

export interface DuelBrief {
  kind: DuelKind;
  id: string;
  san: string;
  fromSq: string;
  toSq: string;
  left: string;
  right: string;
  become: string | null;
  enPassant: boolean;
  check: boolean;
  mate: boolean;
  castle: 'K' | 'Q' | null;
}

export interface DuelCopy {
  versus: string;
  leftRole: string;
  rightRole: string;
  leftName: string;
  rightName: string;
  leftTitle: string;
  rightTitle: string;
  banner: string;
  notation: string;
  squares: string;
  tag: string;
  finisher: string;
  duration: number;
}

const ROLE: Record<string, string> = {
  p: 'PAWN', n: 'KNIGHT', b: 'BISHOP', r: 'ROOK', q: 'QUEEN', k: 'KING',
};
const SIDE: Record<string, string> = { w: 'WHITE', b: 'BLACK' };

function roleWord(piece: string): string {
  return ROLE[piece.toLowerCase()] ?? 'PAWN';
}

function sideWord(piece: string): string {
  return piece === piece.toUpperCase() ? 'WHITE' : 'BLACK';
}

function fullName(piece: string): string {
  return `${sideWord(piece)} ${roleWord(piece)}`;
}

export function briefFromFacts(facts: MoveFacts): DuelBrief | null {
  const squares = { san: facts.san, fromSq: facts.fromSq, toSq: facts.toSq };
  if (facts.castle) {
    const king = facts.mover === facts.mover.toUpperCase() ? 'K' : 'k';
    const rook = king === 'K' ? 'R' : 'r';
    const side = king === 'K' ? 'w' : 'b';
    return {
      kind: 'castle',
      id: `castle:${side}:${facts.castle}`,
      ...squares,
      left: king,
      right: rook,
      become: null,
      enPassant: false,
      check: facts.check,
      mate: false,
      castle: facts.castle,
    };
  }
  if (facts.defender) {
    const become = facts.become;
    const ep = facts.enPassant;
    const id = ep
      ? `ep:${facts.mover}:${facts.defender}`
      : facts.mate
        ? `mate:${facts.mover}:${facts.defender}`
        : become
          ? `capromo:${facts.mover}:${facts.defender}:${become}`
          : `cap:${facts.mover}:${facts.defender}`;
    return {
      kind: 'capture',
      id,
      ...squares,
      left: facts.mover,
      right: facts.defender,
      become,
      enPassant: ep,
      check: facts.check,
      mate: facts.mate,
      castle: null,
    };
  }
  if (facts.become) {
    return {
      kind: 'promo',
      id: `promo:${facts.mover}:${facts.become}`,
      ...squares,
      left: facts.mover,
      right: facts.become,
      become: facts.become,
      enPassant: false,
      check: facts.check,
      mate: facts.mate,
      castle: null,
    };
  }
  if (facts.check || facts.mate) {
    const king = facts.mover === facts.mover.toUpperCase() ? 'k' : 'K';
    return {
      kind: 'check',
      id: `${facts.mate ? 'mate' : 'check'}:${facts.mover}:${king}`,
      ...squares,
      left: facts.mover,
      right: king,
      become: null,
      enPassant: false,
      check: true,
      mate: facts.mate,
      castle: null,
    };
  }
  return null;
}

/** Interesting moves play only when the cutscene frequency says a scene is due. */
export function shouldPlayDuel(opts: {
  frequency: Frequency;
  ply: number;
  lastPly: number;
  rng: () => number;
  facts: MoveFacts;
}): DuelBrief | null {
  const brief = briefFromFacts(opts.facts);
  if (!brief) return null;
  if (!cutsceneDue({ frequency: opts.frequency, ply: opts.ply, lastPly: opts.lastPly, rng: opts.rng })) return null;
  return brief;
}

export function duelCopy(brief: DuelBrief): DuelCopy {
  const left = characterByPiece(brief.left);
  const right = characterByPiece(brief.right);
  const squares = `${brief.fromSq} to ${brief.toSq}`;
  let versus = `${roleWord(brief.left)} vs ${roleWord(brief.right)}`;
  let banner = `${fullName(brief.left)} takes ${fullName(brief.right)}`;
  let tag = '';
  let finisher = 'K.O.';
  if (brief.enPassant) tag = 'EN PASSANT';
  if (brief.become && brief.kind === 'capture') tag = tag ? `${tag} · PROMOTES TO ${roleWord(brief.become)}` : `PROMOTES TO ${roleWord(brief.become)}`;
  if (brief.kind === 'promo') {
    versus = `${roleWord(brief.left)} to ${roleWord(brief.right)}`;
    banner = `${fullName(brief.left)} promotes to ${roleWord(brief.right)}`;
    tag = 'POWER UP';
    finisher = 'PROMOTED';
  } else if (brief.kind === 'castle') {
    const wing = brief.castle === 'Q' ? 'QUEENSIDE' : 'KINGSIDE';
    versus = `${roleWord(brief.left)} & ${roleWord(brief.right)}`;
    banner = `${sideWord(brief.left)} CASTLES ${wing}`;
    tag = 'CASTLING';
    finisher = 'CASTLED';
  } else if (brief.kind === 'check') {
    banner = `${fullName(brief.left)} checks ${fullName(brief.right)}`;
    tag = brief.mate ? 'CHECKMATE' : 'CHECK';
    finisher = brief.mate ? 'CHECKMATE' : 'CHECK';
  } else if (brief.mate) {
    tag = tag ? `${tag} · CHECKMATE` : 'CHECKMATE';
    finisher = 'CHECKMATE';
  } else if (brief.check) {
    tag = tag ? `${tag} · CHECK` : 'CHECK';
    finisher = 'CHECK';
  }
  return {
    versus,
    leftRole: roleWord(brief.left),
    rightRole: roleWord(brief.right),
    leftName: left.name,
    rightName: right.name,
    leftTitle: left.title,
    rightTitle: right.title,
    banner,
    notation: brief.san,
    squares,
    tag,
    finisher,
    duration: scriptOf(brief).duration,
  };
}

interface Script {
  duration: number;
  versusEnd: number;
  hits: number[];
  koAt: number;
  transformAt: number | null;
}

function scriptOf(brief: DuelBrief): Script {
  if (brief.kind === 'castle') {
    return { duration: 3.6, versusEnd: 1.45, hits: [], koAt: 99, transformAt: null };
  }
  if (brief.kind === 'promo') {
    return { duration: 4.4, versusEnd: 1.35, hits: [], koAt: 99, transformAt: 2.15 };
  }
  if (brief.kind === 'check') {
    return {
      duration: brief.mate ? 5.0 : 4.3,
      versusEnd: 1.3,
      hits: [2.05, 2.85],
      koAt: brief.mate ? 3.55 : 99,
      transformAt: null,
    };
  }
  return {
    duration: brief.mate ? 5.6 : 5.2,
    versusEnd: 1.45,
    hits: [2.2, 2.95, 3.65],
    koAt: 4.15,
    transformAt: brief.become ? 3.4 : null,
  };
}

export function duelDuration(brief: DuelBrief): number {
  return scriptOf(brief).duration;
}

export interface DuelPlay {
  brief: DuelBrief;
  t0: number;
  pool: Particle[];
  spawned: boolean[];
  lastNow: number;
  cues: number;
}

export function startDuel(brief: DuelBrief, now: number): DuelPlay {
  return {
    brief,
    t0: now,
    pool: makePool(),
    spawned: scriptOf(brief).hits.map(() => false),
    lastNow: now,
    cues: 0,
  };
}

export function drawDuel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  play: DuelPlay,
  now: number,
  reduce: boolean,
  arena: ArenaId = 'shrine',
): { done: boolean; sfx: 'ko' | 'check' | 'promote' | 'castle' | null } {
  const script = scriptOf(play.brief);
  const copy = duelCopy(play.brief);
  const t = Math.max(0, (now - play.t0) / 1000);
  const dt = Math.min(0.05, Math.max(0, (now - play.lastNow) / 1000));
  play.lastNow = now;
  const hit = activeHit(script, t);
  stepParticles(play.pool, dt);
  if (!reduce) spawnHits(play, script, t, w, h);

  ctx.save();
  ctx.fillStyle = '#100814';
  ctx.fillRect(0, 0, w, h);
  const shake = !reduce && hit && t < hit + 0.22 ? (1 - (t - hit) / 0.22) * Math.min(14, w * 0.012) : 0;
  if (shake > 0) ctx.translate(Math.sin(now * 0.08) * shake, Math.cos(now * 0.07) * shake * 0.65);
  paintBackdrop(ctx, w, h, arena, h > w, now, reduce, t < script.versusEnd ? 'versus' : 'fight');
  if (!reduce && t >= script.versusEnd && t < script.koAt) drawSpeedLines(ctx, w, h, t, hit ? 0.85 : 0.4);

  if (t < script.versusEnd) drawVersus(ctx, w, h, play.brief, copy, t, script.versusEnd, reduce);
  else drawFight(ctx, w, h, play.brief, copy, script, t, reduce, hit);

  ctx.restore();
  if (!reduce && hit && t < hit + 0.07) drawFlash(ctx, w, h, 0.38 * (1 - (t - hit) / 0.07));
  letterbox(ctx, w, h);
  movePlate(ctx, w, h, copy, t < script.versusEnd);

  const sfx = cueFor(play, script, t);
  return { done: t >= script.duration, sfx };
}

function cueFor(play: DuelPlay, script: Script, t: number): 'ko' | 'check' | 'promote' | 'castle' | null {
  const marks: { at: number; sfx: 'ko' | 'check' | 'promote' | 'castle' }[] = [];
  for (const hit of script.hits) marks.push({ at: hit, sfx: 'ko' });
  if (play.brief.kind === 'castle') marks.push({ at: 0.4, sfx: 'castle' });
  if (play.brief.kind === 'promo' && script.transformAt != null) marks.push({ at: script.transformAt, sfx: 'promote' });
  if (play.brief.become && script.transformAt != null) marks.push({ at: script.transformAt, sfx: 'promote' });
  if ((play.brief.mate || play.brief.kind === 'check') && script.koAt < 90) marks.push({ at: script.koAt, sfx: 'check' });
  else if (script.koAt < 90) marks.push({ at: script.koAt, sfx: 'ko' });
  while (play.cues < marks.length && t >= marks[play.cues]!.at) {
    const sfx = marks[play.cues]!.sfx;
    play.cues += 1;
    return sfx;
  }
  return null;
}

function activeHit(script: Script, t: number): number | null {
  for (let i = script.hits.length - 1; i >= 0; i--) {
    const hit = script.hits[i]!;
    if (t >= hit && t < hit + 0.22) return hit;
  }
  return null;
}

function drawVersus(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brief: DuelBrief,
  copy: DuelCopy,
  t: number,
  versusEnd: number,
  reduce: boolean,
): void {
  const slide = reduce ? 1 : easeOut(Math.min(1, t / 0.42));
  const pair = wings(brief);
  const leftX = (-0.22 + (0.24 + 0.22) * slide) * w;
  const rightX = (1.22 - (1.22 - 0.76) * slide) * w;
  const py = h * 0.48;
  const ph = Math.max(140, Math.min(h * 0.5, w * 0.36));
  drawFighter(ctx, pair.west, 'portrait', leftX, py, ph, { face: 'right' });
  drawFighter(ctx, pair.east, 'portrait', rightX, py, ph, { face: 'left' });
  const vsT = reduce ? 1 : easeOut(Math.min(1, Math.max(0, (t - 0.18) / 0.28)));
  ctx.save();
  ctx.translate(w / 2, py);
  ctx.scale(0.4 + 0.6 * vsT, 0.4 + 0.6 * vsT);
  ink(ctx, brief.kind === 'castle' ? '&' : brief.kind === 'promo' ? 'TO' : 'VS', 0, 0, Math.max(36, Math.min(72, w * 0.07)), '#ffe7a8');
  ctx.restore();
  const nameY = Math.min(h * 0.82, py + ph * 0.5 + 20);
  const westWho = characterByPiece(pair.west);
  const eastWho = characterByPiece(pair.east);
  sideCard(ctx, leftX, nameY, roleWord(pair.west), westWho.name, westWho.title, '#ffe7a8');
  sideCard(ctx, rightX, nameY, roleWord(pair.east), eastWho.name, eastWho.title, '#ffb4c8');
  if (t > versusEnd - 0.35 && !reduce) {
    ink(ctx, 'FIGHT', w / 2, h * 0.2, Math.max(28, w * 0.05), '#fff6ea');
  }
}

function drawFight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brief: DuelBrief,
  copy: DuelCopy,
  script: Script,
  t: number,
  reduce: boolean,
  hit: number | null,
): void {
  const floorY = h * 0.8;
  const base = Math.max(160, Math.min(h * 0.62, w * 0.42));
  const impact = !reduce && hit != null && t < hit + 0.08;
  if (brief.kind === 'promo') {
    const powered = script.transformAt != null && t >= script.transformAt;
    const who = powered ? brief.right : brief.left;
    const hop = reduce ? 0 : Math.sin(Math.min(1, (t - script.versusEnd) / 0.4) * Math.PI) * h * 0.05;
    const pose: FighterPose = powered ? 'attack' : 'idle';
    const face = who === who.toUpperCase() ? 'right' : 'left';
    drawFighter(ctx, who, pose, w / 2, floorY - hop, base, {
      face,
      impact: impact || (!reduce && powered && t < (script.transformAt ?? 0) + 0.12),
    });
    if (t >= (script.transformAt ?? 99)) {
      ink(ctx, copy.finisher, w / 2, h * 0.28, Math.max(40, w * 0.07), '#ffe7a8');
    }
    return;
  }
  const fallen = t >= script.koAt;
  const cast = placed(brief, script, t);
  const westPose = poseAt(t, script, brief, cast.westAttacks);
  const eastPose = poseAt(t, script, brief, !cast.westAttacks);
  const westX = placeX(t, script, cast.westAttacks, w * 0.3, 1, w);
  const eastX = placeX(t, script, !cast.westAttacks, w * 0.7, -1, w);
  const hop = !reduce && (westPose === 'attack' || eastPose === 'attack') ? Math.sin(((t % 0.3) / 0.3) * Math.PI) * h * 0.025 : 0;
  const drawWest = () => drawFighter(ctx, cast.west, westPose, westX, floorY - (westPose === 'attack' ? hop : 0), base, {
    face: 'right',
    impact: impact && (westPose === 'hit' || westPose === 'attack'),
  });
  const drawEast = () => drawFighter(ctx, cast.east, eastPose, eastX, floorY - (eastPose === 'attack' ? hop : 0), base, {
    face: 'left',
    impact: impact && (eastPose === 'hit' || eastPose === 'attack'),
  });
  if (cast.westAttacks) {
    drawEast();
    drawWest();
  } else {
    drawWest();
    drawEast();
  }
  if (brief.kind === 'castle') {
    ink(ctx, copy.finisher, w / 2, h * 0.24, Math.max(36, w * 0.06), '#ffe7a8');
  }
  if (hit && t < hit + 0.16) {
    const word = script.hits.indexOf(hit) === script.hits.length - 1 ? 'FINISH' : 'HIT';
    ink(ctx, word, w / 2, floorY - base * 0.62, Math.max(32, w * 0.05), '#fff6ea');
  }
  if (fallen) {
    ink(ctx, copy.finisher, w / 2, h * 0.24, Math.max(42, Math.min(84, w * 0.08)), copy.finisher === 'K.O.' ? '#ffe7a8' : '#fff6ea');
  } else if (brief.kind === 'check' && !brief.mate && t > script.hits[script.hits.length - 1]! + 0.2) {
    ink(ctx, 'CHECK', w / 2, h * 0.24, Math.max(42, w * 0.07), '#ffe7a8');
  }
  tagChip(ctx, w, h, copy.tag);
}

function wings(brief: DuelBrief): { west: string; east: string } {
  const sameSide = brief.kind === 'castle' || brief.kind === 'promo';
  if (sameSide || brief.left === brief.left.toUpperCase()) return { west: brief.left, east: brief.right };
  return { west: brief.right, east: brief.left };
}

function placed(brief: DuelBrief, script: Script, t: number): { west: string; east: string; westAttacks: boolean } {
  const pair = wings(brief);
  const westAttacks = brief.kind === 'castle' || brief.kind === 'promo' || brief.left === brief.left.toUpperCase();
  let west = pair.west;
  let east = pair.east;
  if (brief.kind === 'capture' && brief.become && script.transformAt != null && t >= script.transformAt) {
    if (westAttacks) west = brief.become;
    else east = brief.become;
  }
  return { west, east, westAttacks };
}

function poseAt(t: number, script: Script, brief: DuelBrief, attacker: boolean): FighterPose {
  if (t >= script.koAt) return attacker ? 'idle' : 'ko';
  if (brief.kind === 'check' && !brief.mate && script.hits.length && t >= script.hits[script.hits.length - 1]! + 0.16) {
    return attacker ? 'attack' : 'hit';
  }
  for (let i = script.hits.length - 1; i >= 0; i--) {
    const hit = script.hits[i]!;
    if (t >= hit - 0.2 && t < hit + 0.16) {
      if (attacker) return 'attack';
      return t >= hit ? 'hit' : 'idle';
    }
  }
  return 'idle';
}

function placeX(t: number, script: Script, attacks: boolean, home: number, dir: number, w: number): number {
  for (let i = script.hits.length - 1; i >= 0; i--) {
    const hit = script.hits[i]!;
    const wind = hit - 0.22;
    if (t >= wind && t < hit && attacks) {
      const k = (t - wind) / 0.22;
      return home + dir * w * 0.1 * easeOut(k);
    }
    if (t >= hit && t < hit + 0.2) {
      const k = (t - hit) / 0.2;
      if (attacks) return home + dir * w * 0.1 * (1 - k);
      return home - dir * w * 0.04 * (1 - k);
    }
  }
  return home;
}

function sideCard(ctx: CanvasRenderingContext2D, x: number, y: number, role: string, name: string, title: string, color: string): void {
  ink(ctx, role, x, y, 22, color);
  ink(ctx, name, x, y + 26, 16, '#fff6ea', 'Outfit, ui-rounded, sans-serif');
  ink(ctx, title, x, y + 46, 13, '#f0d0c0', 'Outfit, ui-rounded, sans-serif');
}

function movePlate(ctx: CanvasRenderingContext2D, w: number, h: number, copy: DuelCopy, hero: boolean): void {
  const y = Math.max(36, h * 0.1);
  ink(ctx, copy.banner, w / 2, y, hero ? 22 : 18, '#fff6ea', 'Outfit, ui-rounded, sans-serif');
  ink(ctx, copy.notation, w / 2, y + (hero ? 32 : 26), hero ? 28 : 22, '#ffe7a8');
  ink(ctx, copy.squares, w / 2, y + (hero ? 58 : 48), 14, '#f0d0c0', 'Outfit, ui-rounded, sans-serif');
  if (hero && copy.tag) ink(ctx, copy.tag, w / 2, y + 80, 16, '#ffd0e0', 'Outfit, ui-rounded, sans-serif');
}

function tagChip(ctx: CanvasRenderingContext2D, w: number, h: number, tag: string): void {
  if (!tag) return;
  ink(ctx, tag, w / 2, h * 0.86, 16, '#ffe7a8', 'Outfit, ui-rounded, sans-serif');
}

function letterbox(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const bar = Math.max(18, h * 0.045);
  ctx.fillStyle = '#0c0610';
  ctx.fillRect(0, 0, w, bar);
  ctx.fillRect(0, h - bar, w, bar);
  ctx.fillStyle = '#e7c27a';
  ctx.fillRect(0, bar - 2, w, 2);
  ctx.fillRect(0, h - bar, w, 2);
  ctx.font = '12px Outfit, ui-rounded, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f0d0c0';
  ctx.fillText('Click, tap, or any key to skip', w / 2, h - bar / 2);
}

function ink(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  family = 'Silkscreen, Outfit, ui-monospace, monospace',
): void {
  ctx.font = `${Math.round(size)}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = '#140810';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function easeOut(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - (1 - x) * (1 - x);
}

const ARENA_BG: Record<string, string> = {
  shrine: 'shrine', nave: 'cathedral', dojo: 'dojo', abyss: 'abyss', bamboo: 'bamboo',
};

const ARENA_FIGHT: Record<string, FighterBackground> = {
  shrine: 'bg_arena_throne',
  nave: 'bg_arena_throne',
  dojo: 'bg_arena_board',
  abyss: 'bg_arena_rooftop',
  bamboo: 'bg_arena_board',
};

function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  arena: ArenaId,
  portrait: boolean,
  now: number,
  reduce: boolean,
  phase: 'versus' | 'fight',
): void {
  const packed = phase === 'versus' ? fighterBackdrop('bg_versus') : fighterBackdrop(ARENA_FIGHT[arena] ?? 'bg_arena_throne');
  if (packed) {
    coverImage(ctx, packed, w, h);
  } else {
    ctx.save();
    ctx.globalAlpha = 0.85;
    const image = backdropFor(ARENA_BG[arena] ?? 'shrine', portrait);
    if (image) coverImage(ctx, image, w, h);
    else drawArena(ctx, w, h, arena, now / 1000, reduce);
    ctx.restore();
  }
  const vignette = ctx.createLinearGradient(0, 0, 0, h);
  vignette.addColorStop(0, 'rgba(8, 4, 12, 0.28)');
  vignette.addColorStop(0.18, 'rgba(8, 4, 12, 0)');
  vignette.addColorStop(0.82, 'rgba(8, 4, 12, 0)');
  vignette.addColorStop(1, 'rgba(8, 4, 12, 0.35)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

function spawnHits(play: DuelPlay, script: Script, t: number, w: number, h: number): void {
  for (let i = 0; i < script.hits.length; i++) {
    if (play.spawned[i]) continue;
    const hit = script.hits[i]!;
    if (t < hit || t > hit + 0.08) continue;
    play.spawned[i] = true;
    const x = w * 0.5;
    const y = h * 0.48;
    spawnBurst(play.pool, 'spark', x, y, 10);
    spawnBurst(play.pool, 'slash', x, y, 6);
    spawnBurst(play.pool, 'dust', x, h * 0.74, 6);
  }
}

const SIDES = ['w', 'b'] as const;
const TYPES = ['P', 'N', 'B', 'R', 'Q', 'K'] as const;

function sampleCapture(attacker: string, defender: string, extras: Partial<MoveFacts> = {}): DuelBrief {
  const brief = briefFromFacts({
    san: attacker.toLowerCase() === 'p' ? 'exd5' : `${attacker.toUpperCase()}xd5`,
    fromSq: 'e4',
    toSq: 'd5',
    mover: attacker,
    defender,
    become: null,
    enPassant: false,
    castle: null,
    check: false,
    mate: false,
    ...extras,
  });
  if (!brief) throw new Error(`expected a duel for ${attacker} x ${defender}`);
  return brief;
}

export function galleryCatalog(): { id: string; title: string; group: string; brief: DuelBrief }[] {
  const rows: { id: string; title: string; group: string; brief: DuelBrief }[] = [];
  for (const side of SIDES) {
    for (const att of TYPES) {
      for (const def of TYPES) {
        const attacker = side === 'w' ? att : att.toLowerCase();
        const defender = side === 'w' ? def.toLowerCase() : def;
        const brief = sampleCapture(attacker, defender);
        rows.push({ id: brief.id, title: duelCopy(brief).banner, group: 'capture', brief });
      }
    }
  }
  for (const side of SIDES) {
    const attacker = side === 'w' ? 'P' : 'p';
    const defender = side === 'w' ? 'p' : 'P';
    const brief = briefFromFacts({
      san: 'exd6', fromSq: 'e5', toSq: 'd6', mover: attacker, defender, become: null,
      enPassant: true, castle: null, check: false, mate: false,
    })!;
    rows.push({ id: brief.id, title: duelCopy(brief).banner, group: 'en passant', brief });
  }
  for (const side of SIDES) {
    for (const promo of ['Q', 'R', 'B', 'N'] as const) {
      const pawn = side === 'w' ? 'P' : 'p';
      const become = side === 'w' ? promo : promo.toLowerCase();
      const brief = briefFromFacts({
        san: side === 'w' ? `e8=${promo}` : `e1=${promo}`,
        fromSq: side === 'w' ? 'e7' : 'e2',
        toSq: side === 'w' ? 'e8' : 'e1',
        mover: pawn,
        defender: null,
        become,
        enPassant: false,
        castle: null,
        check: false,
        mate: false,
      })!;
      rows.push({ id: brief.id, title: duelCopy(brief).banner, group: 'promotion', brief });
    }
  }
  for (const side of SIDES) {
    for (const wing of ['K', 'Q'] as const) {
      const mover = side === 'w' ? 'K' : 'k';
      const brief = briefFromFacts({
        san: wing === 'K' ? 'O-O' : 'O-O-O',
        fromSq: side === 'w' ? 'e1' : 'e8',
        toSq: wing === 'K' ? (side === 'w' ? 'g1' : 'g8') : (side === 'w' ? 'c1' : 'c8'),
        mover,
        defender: null,
        become: null,
        enPassant: false,
        castle: wing,
        check: false,
        mate: false,
      })!;
      rows.push({ id: brief.id, title: duelCopy(brief).banner, group: 'castle', brief });
    }
  }
  for (const side of SIDES) {
    for (const att of TYPES) {
      if (att === 'K') continue;
      const attacker = side === 'w' ? att : att.toLowerCase();
      const brief = briefFromFacts({
        san: `${att}f6+`,
        fromSq: 'g4',
        toSq: 'f6',
        mover: attacker,
        defender: null,
        become: null,
        enPassant: false,
        castle: null,
        check: true,
        mate: false,
      })!;
      rows.push({ id: brief.id, title: duelCopy(brief).banner, group: 'check', brief });
    }
  }
  return rows;
}

export function galleryBrief(id: string): DuelBrief | null {
  return galleryCatalog().find((row) => row.id === id)?.brief ?? null;
}

export function demoBrief(name: string): DuelBrief {
  if (name === 'en-passant') {
    return briefFromFacts({
      san: 'exd6', fromSq: 'e5', toSq: 'd6', mover: 'P', defender: 'p', become: null,
      enPassant: true, castle: null, check: false, mate: false,
    })!;
  }
  if (name === 'promo') {
    return briefFromFacts({
      san: 'e8=Q', fromSq: 'e7', toSq: 'e8', mover: 'P', defender: null, become: 'Q',
      enPassant: false, castle: null, check: true, mate: false,
    })!;
  }
  if (name === 'castle') {
    return briefFromFacts({
      san: 'O-O', fromSq: 'e1', toSq: 'g1', mover: 'K', defender: null, become: null,
      enPassant: false, castle: 'K', check: false, mate: false,
    })!;
  }
  if (name === 'mate') {
    return briefFromFacts({
      san: 'Qxf7#', fromSq: 'h5', toSq: 'f7', mover: 'Q', defender: 'p', become: null,
      enPassant: false, castle: null, check: true, mate: true,
    })!;
  }
  if (name === 'check') {
    return briefFromFacts({
      san: 'Nf6+', fromSq: 'g4', toSq: 'f6', mover: 'N', defender: null, become: null,
      enPassant: false, castle: null, check: true, mate: false,
    })!;
  }
  return sampleCapture('P', 'q');
}
