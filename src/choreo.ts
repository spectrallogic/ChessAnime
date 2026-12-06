import type { Cutscene, PanelEffect } from './cutscenes';
import type { AnimName } from './anim';
import type { FightKind } from './roster';

export interface Beat {
  t: number;
  dur: number;
  who: 0 | 1;
  act: AnimName;
  x0: number;
  x1: number;
  hop: number;
  zoom: number;
  shake: number;
  punch: number;
  flash: number;
  lines: boolean;
  spark: number;
  dust: number;
  petal: number;
  slash: number;
  squash: number;
  /** Seconds to hold the strike frame at the start of the beat. */
  hitstop: number;
  panel: number;
}

export interface ActorSample {
  x: number;
  hop: number;
  act: AnimName;
  local: number;
  squash: number;
  hold: boolean;
}

const CLASH = new Set([
  'capture', 'check', 'checkmate', 'fork', 'sacrifice', 'discovered', 'blunder', 'mateInOne',
]);

const cache = new Map<string, Beat[]>();

export function beatsFor(scene: Cutscene): Beat[] {
  const hit = cache.get(scene.id);
  if (hit) return hit;
  const beats = choreograph(scene);
  cache.set(scene.id, beats);
  return beats;
}

export function choreograph(scene: Cutscene): Beat[] {
  const seed = hash(scene.id);
  const beats: Beat[] = [];
  const humor = scene.humor;
  const clash = scene.tags.some((tag) => CLASH.has(tag));
  const gag = seed % 3;

  const add = (t: number, dur: number, who: 0 | 1, fields: Partial<Beat> & { act: AnimName; x0: number; x1: number }) => {
    let x1 = fields.x1;
    const hop = fields.hop ?? 0;
    const squash = fields.squash ?? 0;
    if (Math.abs(x1 - fields.x0) < 0.03 && hop < 0.05 && squash < 0.05) x1 = fields.x0 + (who === 0 ? 0.06 : -0.06);
    beats.push({
      t,
      dur,
      who,
      act: fields.act,
      x0: fields.x0,
      x1,
      hop,
      zoom: fields.zoom ?? 1,
      shake: fields.shake ?? 0,
      punch: fields.punch ?? 0,
      flash: fields.flash ?? 0,
      lines: fields.lines ?? false,
      spark: fields.spark ?? 0,
      dust: fields.dust ?? 0,
      petal: fields.petal ?? 0,
      slash: fields.slash ?? 0,
      squash,
      hitstop: fields.hitstop ?? 0,
      panel: fields.panel ?? 0,
    });
  };

  add(0, 0.85, 0, { act: 'walk', x0: -0.22, x1: 0.24 + (seed % 5) * 0.008, dust: 5, panel: 0 });
  add(0, 0.85, 1, {
    act: humor && gag === 0 ? 'dash' : 'walk',
    x0: 1.22,
    x1: 0.76,
    hop: humor && gag === 0 ? 0.5 : 0.06,
    dust: 5,
    panel: 0,
  });

  scene.panels.forEach((panel, i) => {
    const t0 = 0.85 + i * 1.7;
    const speaker = speakerSide(panel.speaker, i);
    const hot = clash || panel.effect === 'impact' || panel.effect === 'lines' || panel.effect === 'zoom';
    const comic = humor && (i === scene.panels.length - 1 || gag === i % 3);
    if (speaker === 2) {
      bothMove(add, t0, humor, gag, panel.effect, i);
      return;
    }
    const other: 0 | 1 = speaker === 0 ? 1 : 0;
    if (comic && gag === 0) pratfall(add, t0, speaker, other, i);
    else if (comic && gag === 1) doubleTake(add, t0, speaker, other, i);
    else if (comic && gag === 2) chibi(add, t0, speaker, other, i);
    else actOut(add, t0, speaker, other, hot, panel.effect, i, seed);
  });

  return beats;
}

function bothMove(
  add: Add,
  t0: number,
  humor: boolean,
  gag: number,
  effect: PanelEffect,
  panel: number,
): void {
  add(t0, 0.9, 0, { act: 'dash', x0: 0.24, x1: 0.4, hop: 0.18, dust: 3, zoom: 1.08, panel });
  add(t0, 0.9, 1, { act: 'dash', x0: 0.76, x1: 0.6, hop: 0.18, dust: 3, panel });
  add(t0 + 0.9, 0.8, 0, {
    act: 'emote',
    x0: 0.4,
    x1: 0.28,
    hop: humor ? 0.32 : 0.1,
    squash: humor && gag !== 1 ? 0.7 : 0.15,
    petal: effect === 'sparkle' || effect === 'heart' ? 7 : 0,
    panel,
  });
  add(t0 + 0.9, 0.8, 1, {
    act: 'emote',
    x0: 0.6,
    x1: 0.74,
    hop: humor ? 0.28 : 0.1,
    squash: humor ? 0.45 : 0,
    panel,
  });
}

function pratfall(add: Add, t0: number, speaker: 0 | 1, other: 0 | 1, panel: number): void {
  const home = speaker === 0 ? 0.24 : 0.76;
  const away = other === 0 ? 0.18 : 0.82;
  add(t0, 0.55, speaker, { act: 'dash', x0: home, x1: 0.5, hop: 0.75, dust: 3, zoom: 1.12, panel });
  add(t0, 0.55, other, { act: 'walk', x0: other === 0 ? 0.24 : 0.76, x1: away, panel });
  add(t0 + 0.55, 0.7, speaker, {
    act: 'knockback', x0: 0.5, x1: speaker === 0 ? 0.3 : 0.7, hop: 0.22, squash: 1, dust: 8, shake: 5, panel,
  });
  add(t0 + 0.55, 0.7, other, {
    act: 'emote', x0: away, x1: other === 0 ? 0.28 : 0.72, hop: 0.4, squash: 0.45, panel,
  });
  add(t0 + 1.25, 0.45, speaker, {
    act: 'victory', x0: speaker === 0 ? 0.3 : 0.7, x1: speaker === 0 ? 0.36 : 0.64, hop: 0.42, squash: 0.35, panel,
  });
  add(t0 + 1.25, 0.45, other, { act: 'walk', x0: other === 0 ? 0.28 : 0.72, x1: other === 0 ? 0.2 : 0.8, panel });
}

function doubleTake(add: Add, t0: number, speaker: 0 | 1, other: 0 | 1, panel: number): void {
  const a0 = speaker === 0 ? 0.28 : 0.72;
  const a1 = speaker === 0 ? 0.48 : 0.52;
  const back = speaker === 0 ? 0.2 : 0.8;
  add(t0, 0.45, speaker, { act: 'walk', x0: a0, x1: a1, zoom: 1.16, punch: 0.08, panel });
  add(t0, 0.45, other, { act: 'walk', x0: other === 0 ? 0.24 : 0.76, x1: other === 0 ? 0.16 : 0.84, panel });
  add(t0 + 0.45, 0.35, speaker, { act: 'emote', x0: a1, x1: back, squash: 0.9, hop: 0.2, shake: 3, panel });
  add(t0 + 0.45, 0.35, other, {
    act: 'emote', x0: other === 0 ? 0.16 : 0.84, x1: other === 0 ? 0.32 : 0.68, hop: 0.55, squash: 0.75, panel,
  });
  add(t0 + 0.8, 0.9, speaker, { act: 'attack', x0: back, x1: a1, hop: 0.28, dust: 4, slash: 4, panel });
  add(t0 + 0.8, 0.9, other, {
    act: 'hit', x0: other === 0 ? 0.32 : 0.68, x1: other === 0 ? 0.16 : 0.84, squash: 0.4, panel,
  });
}

function chibi(add: Add, t0: number, speaker: 0 | 1, other: 0 | 1, panel: number): void {
  add(t0, 0.4, speaker, {
    act: 'emote', x0: speaker === 0 ? 0.26 : 0.74, x1: speaker === 0 ? 0.32 : 0.68, squash: 1, hop: 0.6, zoom: 1.18, panel,
  });
  add(t0, 0.4, other, {
    act: 'emote', x0: other === 0 ? 0.24 : 0.76, x1: other === 0 ? 0.16 : 0.84, squash: 0.85, hop: 0.45, panel,
  });
  add(t0 + 0.4, 0.5, speaker, {
    act: 'attack',
    x0: speaker === 0 ? 0.32 : 0.68,
    x1: 0.5,
    hop: 0.7,
    squash: 0.35,
    slash: 5,
    dust: 4,
    spark: 4,
    shake: 4,
    flash: 0.4,
    hitstop: 0.08,
    panel,
  });
  add(t0 + 0.4, 0.5, other, { act: 'hit', x0: other === 0 ? 0.16 : 0.84, x1: other === 0 ? 0.34 : 0.66, panel });
  add(t0 + 0.9, 0.8, speaker, { act: 'victory', x0: 0.5, x1: speaker === 0 ? 0.36 : 0.64, hop: 0.32, panel });
  add(t0 + 0.9, 0.8, other, {
    act: 'knockback',
    x0: other === 0 ? 0.34 : 0.66,
    x1: other === 0 ? 0.1 : 0.9,
    hop: 0.38,
    squash: 0.65,
    dust: 6,
    panel,
  });
}

function actOut(
  add: Add,
  t0: number,
  speaker: 0 | 1,
  other: 0 | 1,
  hot: boolean,
  effect: PanelEffect,
  panel: number,
  seed: number,
): void {
  const sx0 = speaker === 0 ? 0.24 : 0.76;
  const close = 0.4 + ((seed >> (panel % 6)) & 3) * 0.015;
  const sx1 = speaker === 0 ? close : 1 - close;
  add(t0, 0.7, speaker, {
    act: hot ? 'dash' : 'walk',
    x0: sx0,
    x1: sx1,
    hop: hot ? 0.22 : 0.08,
    dust: 4,
    zoom: effect === 'zoom' ? 1.16 : 1.06,
    punch: effect === 'zoom' ? 0.1 : 0,
    lines: effect === 'lines',
    panel,
  });
  add(t0, 0.7, other, {
    act: 'walk',
    x0: other === 0 ? 0.24 : 0.76,
    x1: other === 0 ? 0.32 : 0.68,
    hop: 0.1,
    panel,
  });
  add(t0 + 0.7, 0.55, speaker, {
    act: 'attack',
    x0: sx1,
    x1: speaker === 0 ? sx1 + 0.07 : sx1 - 0.07,
    hop: 0.16,
    slash: hot ? 6 : 2,
    spark: effect === 'sparkle' || effect === 'impact' ? 8 : 2,
    petal: effect === 'heart' || effect === 'sparkle' ? 7 : 0,
    flash: hot && effect !== 'quiet' ? 0.42 : effect === 'sparkle' ? 0.22 : 0,
    shake: hot ? 6 : 1,
    punch: hot ? 0.14 : 0.05,
    lines: effect === 'lines' || effect === 'impact',
    hitstop: hot ? 0.08 : 0,
    zoom: 1.12,
    panel,
  });
  add(t0 + 0.7, 0.55, other, {
    act: hot ? 'hit' : 'emote',
    x0: other === 0 ? 0.32 : 0.68,
    x1: hot ? (other === 0 ? 0.14 : 0.86) : (other === 0 ? 0.22 : 0.78),
    hop: hot ? 0.28 : 0.12,
    panel,
  });
  add(t0 + 1.25, 0.45, speaker, {
    act: hot ? 'victory' : 'emote',
    x0: speaker === 0 ? sx1 + 0.07 : sx1 - 0.07,
    x1: speaker === 0 ? 0.32 : 0.68,
    hop: 0.2,
    panel,
  });
  add(t0 + 1.25, 0.45, other, {
    act: hot ? 'knockback' : 'walk',
    x0: hot ? (other === 0 ? 0.14 : 0.86) : (other === 0 ? 0.22 : 0.78),
    x1: other === 0 ? 0.2 : 0.8,
    hop: 0.12,
    dust: hot ? 5 : 1,
    panel,
  });
}

type Add = (t: number, dur: number, who: 0 | 1, fields: Partial<Beat> & { act: AnimName; x0: number; x1: number }) => void;

function speakerSide(speaker: string, index: number): 0 | 1 | 2 {
  if (speaker === 'narrator') return 2;
  if (speaker === 'black') return 1;
  if (speaker === 'white') return 0;
  return index % 2 === 0 ? 0 : 1;
}

export function durationOf(beats: Beat[]): number {
  let end = 0;
  for (const beat of beats) end = Math.max(end, beat.t + beat.dur);
  return end;
}

export function sampleActor(beats: Beat[], who: 0 | 1, time: number): ActorSample {
  let beat: Beat | null = null;
  for (const item of beats) {
    if (item.who !== who) continue;
    if (time + 0.0001 < item.t) continue;
    if (!beat || item.t >= beat.t) beat = item;
  }
  if (!beat) {
    return { x: who === 0 ? -0.2 : 1.2, hop: 0, act: 'idle', local: 0, squash: 0, hold: false };
  }
  const local = Math.max(0, time - beat.t);
  const span = Math.max(0.001, beat.dur);
  let u = Math.max(0, Math.min(1, local / span));
  const hold = beat.hitstop > 0 && local < beat.hitstop;
  if (hold) u = Math.min(u, 0.35);
  const e = u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2;
  const hop = Math.sin(Math.PI * u) * beat.hop;
  return {
    x: beat.x0 + (beat.x1 - beat.x0) * e,
    hop,
    act: beat.act,
    local: hold ? 0.12 : local,
    squash: beat.squash * (hold ? 1 : 1 - u * 0.25),
    hold,
  };
}

export function cameraAt(beats: Beat[], time: number): { zoom: number; shake: number; punch: number; flash: number; lines: boolean } {
  let zoom = 1;
  let shake = 0;
  let punch = 0;
  let flash = 0;
  let lines = false;
  for (const beat of beats) {
    if (time < beat.t || time > beat.t + beat.dur) continue;
    const u = (time - beat.t) / beat.dur;
    zoom = Math.max(zoom, beat.zoom);
    shake = Math.max(shake, beat.shake * (1 - u));
    punch = Math.max(punch, beat.punch * (1 - u));
    if (u < 0.28) flash = Math.max(flash, beat.flash * (1 - u / 0.28));
    if (beat.lines && u < 0.7) lines = true;
  }
  return { zoom, shake, punch, flash, lines };
}

export interface FightBeat {
  t: number;
  dur: number;
  actA: AnimName;
  actD: AnimName;
  ax0: number;
  ax1: number;
  dx0: number;
  dx1: number;
  hopA: number;
  hopD: number;
  shake: number;
  zoom: number;
  punch: number;
  flash: number;
  lines: boolean;
  spark: number;
  dust: number;
  petal: number;
  slash: number;
  squashA: number;
  squashD: number;
  hitstop: number;
}

const PIECE_MOD: Record<string, { hop: number; shake: number; petal: number; slash: number; dust: number; spark: number; reach: number }> = {
  P: { hop: 0.28, shake: 3, petal: 0, slash: 2, dust: 7, spark: 3, reach: 0.1 },
  N: { hop: 0.9, shake: 4, petal: 0, slash: 5, dust: 3, spark: 5, reach: 0.18 },
  B: { hop: 0.48, shake: 2, petal: 8, slash: 2, dust: 1, spark: 4, reach: 0.14 },
  R: { hop: 0.32, shake: 9, petal: 0, slash: 3, dust: 8, spark: 6, reach: 0.16 },
  Q: { hop: 0.42, shake: 5, petal: 3, slash: 8, dust: 2, spark: 6, reach: 0.2 },
  K: { hop: 0.24, shake: 3, petal: 1, slash: 3, dust: 2, spark: 2, reach: 0.12 },
};

export function fightScript(type: string, kind: FightKind): FightBeat[] {
  const mod = PIECE_MOD[type.toUpperCase()] ?? PIECE_MOD.P!;
  if (kind === 'rush') return rush(mod);
  if (kind === 'arc') return arc(mod);
  if (kind === 'leap') return leap(mod);
  return gag(mod);
}

function rush(m: typeof PIECE_MOD.P): FightBeat[] {
  return [
    fb(0, 0.26, 'dash', 'walk', 0.18, 0.38, 0.78, 0.7, m.hop * 0.2, 0, m),
    fb(0.26, 0.22, 'attack', 'hit', 0.38, 0.5, 0.7, 0.62, 0.05, 0.1, m, true),
    fb(0.48, 0.2, 'attack', 'hit', 0.46, 0.56, 0.62, 0.74, m.hop * 0.15, 0.16, m, true),
    fb(0.68, 0.18, 'dash', 'knockback', 0.56, 0.42, 0.74, 0.9, 0.08, m.hop * 0.45, m),
    fb(0.86, 0.14, 'victory', 'knockback', 0.42, 0.34, 0.9, 0.96, m.hop * 0.35, 0.1, m),
  ];
}

function arc(m: typeof PIECE_MOD.P): FightBeat[] {
  return [
    fb(0, 0.22, 'walk', 'idle', 0.42, 0.22, 0.72, 0.8, 0, 0, m, false, true),
    fb(0.22, 0.3, 'dash', 'walk', 0.22, 0.58, 0.8, 0.66, m.hop * 0.25, 0.05, m, false, true),
    fb(0.52, 0.24, 'attack', 'hit', 0.58, 0.7, 0.66, 0.58, m.hop * 0.2, 0.12, m, true, true),
    fb(0.76, 0.24, 'emote', 'knockback', 0.7, 0.48, 0.58, 0.92, 0.1, m.hop * 0.55, m),
  ];
}

function leap(m: typeof PIECE_MOD.P): FightBeat[] {
  return [
    fb(0, 0.16, 'emote', 'walk', 0.2, 0.24, 0.78, 0.7, 0.05, 0, m),
    fb(0.16, 0.34, 'dash', 'emote', 0.24, 0.62, 0.7, 0.74, m.hop, 0.08, m),
    fb(0.5, 0.22, 'attack', 'hit', 0.62, 0.52, 0.74, 0.6, m.hop * 0.35, 0.2, m, true),
    fb(0.72, 0.28, 'victory', 'knockback', 0.52, 0.36, 0.6, 0.9, m.hop * 0.4, m.hop * 0.5, m),
  ];
}

function gag(m: typeof PIECE_MOD.P): FightBeat[] {
  return [
    fb(0, 0.24, 'emote', 'emote', 0.34, 0.2, 0.7, 0.82, 0.15, 0.2, m, false, false, true),
    fb(0.24, 0.22, 'dash', 'walk', 0.2, 0.55, 0.82, 0.68, m.hop * 0.8, 0, m, false, false, true),
    fb(0.46, 0.16, 'knockback', 'emote', 0.55, 0.4, 0.68, 0.6, 0.1, 0.35, m, false, false, true),
    fb(0.62, 0.2, 'attack', 'hit', 0.4, 0.58, 0.6, 0.66, 0.2, 0.05, m, true, false, true),
    fb(0.82, 0.18, 'victory', 'knockback', 0.58, 0.36, 0.66, 0.94, m.hop * 0.45, 0.3, m, false, false, true),
  ];
}

function fb(
  t: number,
  dur: number,
  actA: AnimName,
  actD: AnimName,
  ax0: number,
  ax1: number,
  dx0: number,
  dx1: number,
  hopA: number,
  hopD: number,
  m: typeof PIECE_MOD.P,
  hit = false,
  wide = false,
  comic = false,
): FightBeat {
  return {
    t,
    dur,
    actA,
    actD,
    ax0,
    ax1,
    dx0,
    dx1,
    hopA,
    hopD,
    shake: hit ? m.shake : comic ? 2 : 0,
    zoom: hit ? 1.14 : wide ? 1.06 : 1,
    punch: hit ? 0.12 : 0,
    flash: hit ? 0.45 : 0,
    lines: wide || hit,
    spark: hit ? m.spark : 0,
    dust: m.dust > 0 && (hit || actA === 'dash' || actA === 'knockback') ? m.dust : 0,
    petal: m.petal > 0 && (hit || comic) ? m.petal : 0,
    slash: hit ? m.slash + m.reach * 10 : wide ? 2 : 0,
    squashA: comic && actA === 'emote' ? 0.9 : comic && actA === 'knockback' ? 1 : 0,
    squashD: actD === 'hit' ? 0.35 : comic && actD === 'emote' ? 0.7 : 0,
    hitstop: hit ? 0.07 : 0,
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
