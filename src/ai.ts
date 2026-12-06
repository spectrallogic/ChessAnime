import {
  type Game,
  type Move,
  inCheck,
  insufficientMaterial,
  legalMoves,
  makeMove,
  moveUci,
  pieceValue,
  repetitionCount,
  unmakeMove,
  findLegal,
} from './chess';

export interface SearchOpts {
  depth: number;
  ms: number;
  /** Centipawn window for human-like choice. 0 plays the best move. */
  randomness: number;
  /** Chance to ignore the search and play any legal move. */
  blunder: number;
  rnd: () => number;
}

export interface SearchResult {
  uci: string;
  score: number;
  depth: number;
}

const PST_P = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];
const PST_N = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];
const PST_B = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];
const PST_R = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];
const PST_Q = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];
const PST_K = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const TABLES: Record<string, number[]> = { p: PST_P, n: PST_N, b: PST_B, r: PST_R, q: PST_Q, k: PST_K };

function pst(piece: string, sq: number, white: boolean): number {
  const k = piece.toLowerCase();
  const table = TABLES[k];
  const idx = white ? sq : sq ^ 56;
  return table[idx] ?? 0;
}

export function evaluate(game: Game): number {
  let score = 0;
  let wb = 0;
  let bb = 0;
  for (let i = 0; i < 64; i++) {
    const p = game.board[i];
    if (!p) continue;
    const white = p === p.toUpperCase();
    const val = pieceValue(p) + pst(p, i, white);
    score += white ? val : -val;
    if (p === 'B') wb++;
    else if (p === 'b') bb++;
  }
  if (wb >= 2) score += 30;
  if (bb >= 2) score -= 30;
  return game.turn === 'w' ? score : -score;
}

interface TTEntry {
  depth: number;
  score: number;
  flag: 'e' | 'l' | 'u';
  uci: string;
}

function mvv(game: Game, m: Move): number {
  const victim = m.enPassant ? 100 : pieceValue(game.board[m.to]);
  const attacker = pieceValue(game.board[m.from]);
  let s = victim ? 10 * victim - attacker : 0;
  if (m.promotion === 'q') s += 900;
  else if (m.promotion) s += 400;
  if (m.castle) s += 40;
  return s;
}

function ordered(game: Game, moves: Move[], hint?: string): Move[] {
  const decorated = moves.map((m, i) => ({ m, s: mvv(game, m) + (hint && moveUci(m) === hint ? 10_000 : 0), i }));
  decorated.sort((a, b) => b.s - a.s || a.i - b.i);
  return decorated.map((d) => d.m);
}

export function search(game: Game, opts: SearchOpts): SearchResult {
  const moves = legalMoves(game);
  if (!moves.length) return { uci: '', score: 0, depth: 0 };
  if (opts.blunder > 0 && opts.rnd() < opts.blunder) {
    const m = moves[Math.floor(opts.rnd() * moves.length)]!;
    return { uci: moveUci(m), score: 0, depth: 0 };
  }
  const deadline = Date.now() + Math.max(1, opts.ms);
  const tt = new Map<string, TTEntry>();
  let bestUci = moveUci(moves[0]!);
  let bestScore = -Infinity;
  let doneDepth = 1;
  const maxDepth = Math.max(1, opts.depth);
  let aborted = false;
  const stop = () => {
    if (!aborted && Date.now() > deadline) aborted = true;
    return aborted;
  };

  for (let depth = 1; depth <= maxDepth; depth++) {
    let alpha = -200_000;
    const beta = 200_000;
    let localBest = bestUci;
    let localScore = -Infinity;
    const orderedMoves = ordered(game, moves, bestUci);
    for (const m of orderedMoves) {
      if (stop()) break;
      makeMove(game, m);
      const score = -negamax(game, depth - 1, -beta, -alpha, 1, tt, stop);
      unmakeMove(game);
      if (aborted) break;
      if (score > localScore) {
        localScore = score;
        localBest = moveUci(m);
      }
      if (score > alpha) alpha = score;
    }
    if (aborted && depth > 1) break;
    bestUci = localBest;
    bestScore = localScore;
    doneDepth = depth;
    if (bestScore > 90_000) break;
  }

  if (opts.randomness > 0) {
    const scored: { uci: string; score: number }[] = [];
    for (const m of moves) {
      makeMove(game, m);
      const score = -negamax(game, Math.max(0, doneDepth - 1), -200_000, 200_000, 1, tt, () => false);
      unmakeMove(game);
      scored.push({ uci: moveUci(m), score });
    }
    const top = Math.max(...scored.map((s) => s.score));
    const window = scored.filter((s) => s.score >= top - opts.randomness);
    const pick = window[Math.floor(opts.rnd() * window.length)] ?? scored[0]!;
    return { uci: pick.uci, score: pick.score, depth: doneDepth };
  }
  return { uci: bestUci, score: bestScore, depth: doneDepth };
}

function negamax(
  game: Game,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  tt: Map<string, TTEntry>,
  stop: () => boolean,
): number {
  if (stop()) return evaluate(game);
  const alpha0 = alpha;
  const key = game.trackKeys ? game.keys[game.keys.length - 1]! : '';
  const hit = key ? tt.get(key) : undefined;
  if (hit && hit.depth >= depth) {
    if (hit.flag === 'e') return hit.score;
    if (hit.flag === 'l' && hit.score > alpha) alpha = hit.score;
    else if (hit.flag === 'u' && hit.score < beta) beta = hit.score;
    if (alpha >= beta) return hit.score;
  }
  if (game.halfmove >= 100 || (game.trackKeys && repetitionCount(game) >= 3) || insufficientMaterial(game.board)) {
    return 0;
  }
  if (depth <= 0) return quiesce(game, alpha, beta, ply, stop);

  const moves = legalMoves(game);
  if (!moves.length) return inCheck(game) ? -100_000 + ply : 0;
  const hint = hit?.uci;
  let best = -200_000;
  let bestUci = moveUci(moves[0]!);
  for (const m of ordered(game, moves, hint)) {
    if (stop()) break;
    makeMove(game, m);
    const score = -negamax(game, depth - 1, -beta, -alpha, ply + 1, tt, stop);
    unmakeMove(game);
    if (score > best) {
      best = score;
      bestUci = moveUci(m);
    }
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  if (key && !stop()) {
    const flag: TTEntry['flag'] = best <= alpha0 ? 'u' : best >= beta ? 'l' : 'e';
    tt.set(key, { depth, score: best, flag, uci: bestUci });
  }
  return best;
}

function quiesce(game: Game, alpha: number, beta: number, ply: number, stop: () => boolean): number {
  const stand = evaluate(game);
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  if (ply > 8 || stop()) return alpha;
  const noisy = legalMoves(game).filter((m) => m.promotion || m.enPassant || game.board[m.to]);
  for (const m of ordered(game, noisy)) {
    if (stop()) break;
    makeMove(game, m);
    const score = -quiesce(game, -beta, -alpha, ply + 1, stop);
    unmakeMove(game);
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

export function uciFromSearch(game: Game, uci: string): Move | null {
  return findLegal(game, uci);
}

export type LevelId = 'lantern' | 'breeze' | 'storm' | 'moon' | 'eclipse';

export const LEVELS: { id: LevelId; name: string; blurb: string; depth: number; ms: number; randomness: number; blunder: number }[] = [
  { id: 'lantern', name: 'Lantern', blurb: 'Learning the steps. Misses tactics on purpose.', depth: 1, ms: 80, randomness: 180, blunder: 0.28 },
  { id: 'breeze', name: 'Breeze', blurb: 'Sees a move ahead. Still daydreams.', depth: 2, ms: 160, randomness: 80, blunder: 0.08 },
  { id: 'storm', name: 'Storm', blurb: 'A real opponent. Punishes hanging pieces.', depth: 3, ms: 360, randomness: 15, blunder: 0 },
  { id: 'moon', name: 'Moon', blurb: 'Searches deep and rarely blinks.', depth: 4, ms: 900, randomness: 0, blunder: 0 },
  { id: 'eclipse', name: 'Eclipse', blurb: 'The strong setting. Give it a second to think.', depth: 5, ms: 1700, randomness: 0, blunder: 0 },
];

export function levelById(id: string) {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[2]!;
}
