/** Chess rules. Indexes: 0 = a1 … 7 = h1, 56 = a8 … 63 = h8. */

export type Color = 'w' | 'b';
export type Piece = 'P' | 'N' | 'B' | 'R' | 'Q' | 'K' | 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Promo = 'q' | 'r' | 'b' | 'n';

export interface Move {
  from: number;
  to: number;
  promotion?: Promo;
  enPassant?: boolean;
  castle?: 'K' | 'Q';
}

interface Undo {
  move: Move;
  captured: Piece | null;
  castling: number;
  ep: number;
  halfmove: number;
  fullmove: number;
  captureStreak: number;
  quietPlies: number;
  gaveCheck: boolean;
}

export interface Game {
  board: (Piece | null)[];
  turn: Color;
  /** Bits: white K=1, white Q=2, black k=4, black q=8. */
  castling: number;
  /** En-passant target square, or -1. */
  ep: number;
  halfmove: number;
  fullmove: number;
  history: Undo[];
  /** Position keys including the current one, for threefold. */
  keys: string[];
  ucis: string[];
  captureStreak: number;
  quietPlies: number;
  captures: number;
  /** Piece kind of each move played, parallel to `ucis`. */
  movers: string[];
  /** True when the move that reached this position gave check. */
  checkHist: boolean[];
  castled: { w: 'K' | 'Q' | null; b: 'K' | 'Q' | null };
  /** When false, make/unmake skips repetition keys (perft). */
  trackKeys: boolean;
}

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const WK = 1;
const WQ = 2;
const BK = 4;
const BQ = 8;

const KNIGHT: ReadonlyArray<readonly [number, number]> = [
  [1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1],
];
const KING: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
];
const ROOK: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
];
const BISHOP: ReadonlyArray<readonly [number, number]> = [
  [1, 1], [1, -1], [-1, 1], [-1, -1],
];

export function colorOf(p: Piece): Color {
  return p === p.toUpperCase() ? 'w' : 'b';
}

export function kindOf(p: Piece): 'p' | 'n' | 'b' | 'r' | 'q' | 'k' {
  return p.toLowerCase() as 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
}

export function opp(c: Color): Color {
  return c === 'w' ? 'b' : 'w';
}

export function sqName(sq: number): string {
  return 'abcdefgh'[sq & 7] + String((sq >> 3) + 1);
}

export function parseSq(s: string): number {
  const f = s.charCodeAt(0) - 97;
  const r = s.charCodeAt(1) - 49;
  if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
  return r * 8 + f;
}

function at(sq: number, df: number, dr: number): number {
  const f = (sq & 7) + df;
  const r = (sq >> 3) + dr;
  if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
  return r * 8 + f;
}

export function pieceValue(p: Piece | null | undefined): number {
  if (!p) return 0;
  switch (kindOf(p)) {
    case 'p': return 100;
    case 'n': return 320;
    case 'b': return 330;
    case 'r': return 500;
    case 'q': return 900;
    default: return 0;
  }
}

/** White-positive material, kings ignored. */
export function material(board: (Piece | null)[]): number {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const v = pieceValue(p);
    s += colorOf(p) === 'w' ? v : -v;
  }
  return s;
}

export function newGame(): Game {
  return loadFen(START_FEN);
}

export function loadFen(fen: string): Game {
  const parts = fen.trim().split(/\s+/);
  const board: (Piece | null)[] = Array(64).fill(null);
  const ranks = parts[0].split('/');
  if (ranks.length !== 8) throw new Error('FEN needs 8 ranks');
  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of ranks[r] ?? '') {
      if (ch >= '1' && ch <= '8') f += ch.charCodeAt(0) - 48;
      else {
        if (!'PNBRQKpnbrqk'.includes(ch) || f > 7) throw new Error(`bad FEN rank ${ranks[r]}`);
        board[(7 - r) * 8 + f] = ch as Piece;
        f++;
      }
    }
    if (f !== 8) throw new Error(`FEN rank width ${ranks[r]}`);
  }
  let castling = 0;
  const c = parts[2] ?? '-';
  if (c.includes('K')) castling |= WK;
  if (c.includes('Q')) castling |= WQ;
  if (c.includes('k')) castling |= BK;
  if (c.includes('q')) castling |= BQ;
  const ep = !parts[3] || parts[3] === '-' ? -1 : parseSq(parts[3]);
  const game: Game = {
    board,
    turn: parts[1] === 'b' ? 'b' : 'w',
    castling,
    ep,
    halfmove: Number(parts[4] ?? 0) || 0,
    fullmove: Number(parts[5] ?? 1) || 1,
    history: [],
    keys: [],
    ucis: [],
    captureStreak: 0,
    quietPlies: 0,
    captures: 0,
    movers: [],
    checkHist: [],
    castled: { w: null, b: null },
    trackKeys: true,
  };
  game.keys.push(positionKey(game));
  return game;
}

export function toFen(game: Game): string {
  let rows = '';
  for (let r = 7; r >= 0; r--) {
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = game.board[r * 8 + f];
      if (!p) empty++;
      else {
        if (empty) rows += empty;
        rows += p;
        empty = 0;
      }
    }
    if (empty) rows += empty;
    if (r) rows += '/';
  }
  let c = '';
  if (game.castling & WK) c += 'K';
  if (game.castling & WQ) c += 'Q';
  if (game.castling & BK) c += 'k';
  if (game.castling & BQ) c += 'q';
  if (!c) c = '-';
  const ep = epIfCapturable(game);
  return `${rows} ${game.turn} ${c} ${ep < 0 ? '-' : sqName(ep)} ${game.halfmove} ${game.fullmove}`;
}

/** Ep square counts only when an enemy pawn can actually take it. */
export function epIfCapturable(game: Game): number {
  if (game.ep < 0) return -1;
  const ep = game.ep;
  const file = ep & 7;
  const rank = ep >> 3;
  const pawnRank = game.turn === 'w' ? rank - 1 : rank + 1;
  if (pawnRank < 0 || pawnRank > 7) return -1;
  const pawn: Piece = game.turn === 'w' ? 'P' : 'p';
  for (const df of [-1, 1]) {
    const f = file + df;
    if (f < 0 || f > 7) continue;
    if (game.board[pawnRank * 8 + f] === pawn) return ep;
  }
  return -1;
}

export function positionKey(game: Game): string {
  let a = 2166136261;
  let b = 2166136261 ^ 0x9e3779b9;
  for (let i = 0; i < 64; i++) {
    const c = game.board[i] ? game.board[i]!.charCodeAt(0) : 46;
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b ^ (c + i), 2246822519);
  }
  const ep = epIfCapturable(game);
  a = Math.imul(a ^ game.castling ^ (game.turn === 'w' ? 0x11 : 0x22), 16777619);
  b = Math.imul(b ^ (ep + 3), 2246822519);
  return (a >>> 0).toString(16) + (b >>> 0).toString(16);
}

export function repetitionCount(game: Game): number {
  const key = game.keys[game.keys.length - 1];
  let n = 0;
  for (let i = 0; i < game.keys.length; i++) if (game.keys[i] === key) n++;
  return n;
}

export function isAttacked(board: (Piece | null)[], sq: number, by: Color): boolean {
  const pawn: Piece = by === 'w' ? 'P' : 'p';
  const pawnDr = by === 'w' ? -1 : 1;
  for (const df of [-1, 1]) {
    const from = at(sq, df, pawnDr);
    if (from >= 0 && board[from] === pawn) return true;
  }
  const knight: Piece = by === 'w' ? 'N' : 'n';
  for (const [df, dr] of KNIGHT) {
    const from = at(sq, df, dr);
    if (from >= 0 && board[from] === knight) return true;
  }
  const king: Piece = by === 'w' ? 'K' : 'k';
  for (const [df, dr] of KING) {
    const from = at(sq, df, dr);
    if (from >= 0 && board[from] === king) return true;
  }
  const rook: Piece = by === 'w' ? 'R' : 'r';
  const bishop: Piece = by === 'w' ? 'B' : 'b';
  const queen: Piece = by === 'w' ? 'Q' : 'q';
  for (const [df, dr] of ROOK) {
    let s = sq;
    for (;;) {
      s = at(s, df, dr);
      if (s < 0) break;
      const p = board[s];
      if (!p) continue;
      if (p === rook || p === queen) return true;
      break;
    }
  }
  for (const [df, dr] of BISHOP) {
    let s = sq;
    for (;;) {
      s = at(s, df, dr);
      if (s < 0) break;
      const p = board[s];
      if (!p) continue;
      if (p === bishop || p === queen) return true;
      break;
    }
  }
  return false;
}

export function kingSquare(board: (Piece | null)[], color: Color): number {
  const want: Piece = color === 'w' ? 'K' : 'k';
  for (let i = 0; i < 64; i++) if (board[i] === want) return i;
  return -1;
}

export function inCheck(game: Game, color: Color = game.turn): boolean {
  const k = kingSquare(game.board, color);
  if (k < 0) return false;
  return isAttacked(game.board, k, opp(color));
}

function pushPromo(moves: Move[], from: number, to: number, color: Color): void {
  const rank = to >> 3;
  const last = color === 'w' ? 7 : 0;
  if (rank === last) {
    moves.push({ from, to, promotion: 'q' });
    moves.push({ from, to, promotion: 'r' });
    moves.push({ from, to, promotion: 'b' });
    moves.push({ from, to, promotion: 'n' });
  } else {
    moves.push({ from, to });
  }
}

function slide(
  board: (Piece | null)[],
  sq: number,
  us: Color,
  dirs: ReadonlyArray<readonly [number, number]>,
  moves: Move[],
): void {
  for (const [df, dr] of dirs) {
    let s = sq;
    for (;;) {
      s = at(s, df, dr);
      if (s < 0) break;
      const p = board[s];
      if (!p) moves.push({ from: sq, to: s });
      else {
        if (colorOf(p) !== us) moves.push({ from: sq, to: s });
        break;
      }
    }
  }
}

export function pseudoMoves(game: Game): Move[] {
  const moves: Move[] = [];
  const us = game.turn;
  const board = game.board;
  const dir = us === 'w' ? 1 : -1;
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (!p || colorOf(p) !== us) continue;
    const k = kindOf(p);
    if (k === 'p') {
      const one = at(sq, 0, dir);
      if (one >= 0 && !board[one]) {
        pushPromo(moves, sq, one, us);
        const home = us === 'w' ? (sq >> 3) === 1 : (sq >> 3) === 6;
        const two = at(sq, 0, dir * 2);
        if (home && two >= 0 && !board[two]) moves.push({ from: sq, to: two });
      }
      for (const df of [-1, 1]) {
        const cap = at(sq, df, dir);
        if (cap < 0) continue;
        const t = board[cap];
        if (t && colorOf(t) !== us) pushPromo(moves, sq, cap, us);
        else if (cap === game.ep) {
          const victimSq = cap + (us === 'w' ? -8 : 8);
          const victim = board[victimSq];
          if (victim && kindOf(victim) === 'p' && colorOf(victim) !== us) {
            moves.push({ from: sq, to: cap, enPassant: true });
          }
        }
      }
    } else if (k === 'n') {
      for (const [df, dr] of KNIGHT) {
        const t = at(sq, df, dr);
        if (t < 0) continue;
        const occ = board[t];
        if (!occ || colorOf(occ) !== us) moves.push({ from: sq, to: t });
      }
    } else if (k === 'b') slide(board, sq, us, BISHOP, moves);
    else if (k === 'r') slide(board, sq, us, ROOK, moves);
    else if (k === 'q') {
      slide(board, sq, us, ROOK, moves);
      slide(board, sq, us, BISHOP, moves);
    } else if (k === 'k') {
      for (const [df, dr] of KING) {
        const t = at(sq, df, dr);
        if (t < 0) continue;
        const occ = board[t];
        if (!occ || colorOf(occ) !== us) moves.push({ from: sq, to: t });
      }
      const rights = us === 'w' ? [WK, WQ] : [BK, BQ];
      const home = us === 'w' ? 4 : 60;
      if (sq === home) {
        if (game.castling & rights[0]) tryCastle(game, us, 'K', moves);
        if (game.castling & rights[1]) tryCastle(game, us, 'Q', moves);
      }
    }
  }
  return moves;
}

function tryCastle(game: Game, us: Color, side: 'K' | 'Q', moves: Move[]): void {
  const board = game.board;
  const rank = us === 'w' ? 0 : 7;
  const kingFrom = rank * 8 + 4;
  const enemy = opp(us);
  if (isAttacked(board, kingFrom, enemy)) return;
  if (side === 'K') {
    const f = rank * 8 + 5;
    const g = rank * 8 + 6;
    const rook = rank * 8 + 7;
    const rookPiece: Piece = us === 'w' ? 'R' : 'r';
    if (board[f] || board[g] || board[rook] !== rookPiece) return;
    if (isAttacked(board, f, enemy) || isAttacked(board, g, enemy)) return;
    moves.push({ from: kingFrom, to: g, castle: 'K' });
  } else {
    const d = rank * 8 + 3;
    const c = rank * 8 + 2;
    const b = rank * 8 + 1;
    const rook = rank * 8;
    const rookPiece: Piece = us === 'w' ? 'R' : 'r';
    if (board[d] || board[c] || board[b] || board[rook] !== rookPiece) return;
    if (isAttacked(board, d, enemy) || isAttacked(board, c, enemy)) return;
    moves.push({ from: kingFrom, to: c, castle: 'Q' });
  }
}

export function makeMove(game: Game, move: Move): void {
  const board = game.board;
  const us = game.turn;
  const piece = board[move.from];
  if (!piece) throw new Error(`empty from ${sqName(move.from)}`);
  const undo: Undo = {
    move,
    captured: move.enPassant ? board[move.to + (us === 'w' ? -8 : 8)] : board[move.to],
    castling: game.castling,
    ep: game.ep,
    halfmove: game.halfmove,
    fullmove: game.fullmove,
    captureStreak: game.captureStreak,
    quietPlies: game.quietPlies,
    gaveCheck: false,
  };
  board[move.from] = null;
  if (move.enPassant) {
    const capSq = move.to + (us === 'w' ? -8 : 8);
    board[capSq] = null;
  }
  let placed: Piece = piece;
  if (move.promotion) {
    placed = (us === 'w' ? move.promotion.toUpperCase() : move.promotion) as Piece;
  }
  board[move.to] = placed;
  if (move.castle === 'K') {
    const rank = us === 'w' ? 0 : 7;
    board[rank * 8 + 7] = null;
    board[rank * 8 + 5] = us === 'w' ? 'R' : 'r';
    game.castled[us] = 'K';
  } else if (move.castle === 'Q') {
    const rank = us === 'w' ? 0 : 7;
    board[rank * 8] = null;
    board[rank * 8 + 3] = us === 'w' ? 'R' : 'r';
    game.castled[us] = 'Q';
  }

  // Castling rights: king move, rook move off a corner, or a capture on a corner.
  if (kindOf(piece) === 'k') {
    game.castling &= us === 'w' ? ~(WK | WQ) : ~(BK | BQ);
  }
  clearRookRight(game, move.from);
  clearRookRight(game, move.to);

  const captured = undo.captured;
  const pawnMove = kindOf(piece) === 'p';
  if (pawnMove || captured) game.halfmove = 0;
  else game.halfmove++;

  if (captured) {
    game.captureStreak++;
    game.quietPlies = 0;
    game.captures++;
  } else {
    game.quietPlies++;
    if (game.quietPlies >= 6) game.captureStreak = 0;
  }
  game.movers.push(kindOf(piece));

  if (pawnMove && Math.abs(move.to - move.from) === 16) game.ep = (move.from + move.to) >> 1;
  else game.ep = -1;

  if (us === 'b') game.fullmove++;
  game.turn = opp(us);
  undo.gaveCheck = inCheck(game);
  game.checkHist.push(undo.gaveCheck);
  game.history.push(undo);
  game.ucis.push(moveUci(move));
  if (game.trackKeys) game.keys.push(positionKey(game));
}

function clearRookRight(game: Game, sq: number): void {
  if (sq === 0) game.castling &= ~WQ;
  else if (sq === 7) game.castling &= ~WK;
  else if (sq === 56) game.castling &= ~BQ;
  else if (sq === 63) game.castling &= ~BK;
}

export function unmakeMove(game: Game): void {
  const undo = game.history.pop();
  if (!undo) return;
  const move = undo.move;
  const us = opp(game.turn);
  const board = game.board;
  if (move.castle === 'K') {
    const rank = us === 'w' ? 0 : 7;
    board[rank * 8 + 5] = null;
    board[rank * 8 + 7] = us === 'w' ? 'R' : 'r';
  } else if (move.castle === 'Q') {
    const rank = us === 'w' ? 0 : 7;
    board[rank * 8 + 3] = null;
    board[rank * 8] = us === 'w' ? 'R' : 'r';
  }
  const moved = board[move.to];
  if (move.promotion) board[move.from] = us === 'w' ? 'P' : 'p';
  else board[move.from] = moved;
  if (move.enPassant) {
    board[move.to] = null;
    const capSq = move.to + (us === 'w' ? -8 : 8);
    board[capSq] = undo.captured;
  } else {
    board[move.to] = undo.captured;
  }
  game.turn = us;
  game.castling = undo.castling;
  game.ep = undo.ep;
  game.halfmove = undo.halfmove;
  game.fullmove = undo.fullmove;
  game.captureStreak = undo.captureStreak;
  game.quietPlies = undo.quietPlies;
  if (undo.captured) game.captures--;
  game.movers.pop();
  game.checkHist.pop();
  game.ucis.pop();
  if (game.trackKeys) game.keys.pop();
  if (move.castle) game.castled[us] = null;
}

export function legalMoves(game: Game): Move[] {
  const pseudo = pseudoMoves(game);
  const legal: Move[] = [];
  const us = game.turn;
  for (const m of pseudo) {
    makeMove(game, m);
    const bad = inCheck(game, us);
    unmakeMove(game);
    if (!bad) legal.push(m);
  }
  return legal;
}

export type StatusKind =
  | 'play'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'repetition'
  | 'fifty'
  | 'insufficient';

export interface Status {
  kind: StatusKind;
  winner?: Color;
}

export function insufficientMaterial(board: (Piece | null)[]): boolean {
  let wn = 0, bn = 0, wb = 0, bb = 0;
  let wColor = -1, bColor = -1;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || kindOf(p) === 'k') continue;
    const k = kindOf(p);
    if (k === 'p' || k === 'r' || k === 'q') return false;
    const light = ((i & 7) + (i >> 3)) & 1;
    if (k === 'n') {
      if (colorOf(p) === 'w') wn++;
      else bn++;
    } else if (colorOf(p) === 'w') {
      wb++;
      wColor = light;
    } else {
      bb++;
      bColor = light;
    }
  }
  const minors = wn + bn + wb + bb;
  if (minors === 0) return true;
  if (minors === 1) return true;
  if (wn + bn === 0 && wb === 1 && bb === 1 && wColor === bColor) return true;
  return false;
}

export function status(game: Game): Status {
  const moves = legalMoves(game);
  const check = inCheck(game);
  if (moves.length === 0 && check) return { kind: 'checkmate', winner: opp(game.turn) };
  if (moves.length === 0) return { kind: 'stalemate' };
  if (game.halfmove >= 100) return { kind: 'fifty' };
  if (game.trackKeys && repetitionCount(game) >= 3) return { kind: 'repetition' };
  if (insufficientMaterial(game.board)) return { kind: 'insufficient' };
  if (check) return { kind: 'check' };
  return { kind: 'play' };
}

export function moveUci(move: Move): string {
  return sqName(move.from) + sqName(move.to) + (move.promotion ?? '');
}

export function findLegal(game: Game, uci: string): Move | null {
  const want = uci.trim().toLowerCase();
  for (const m of legalMoves(game)) if (moveUci(m) === want) return m;
  return null;
}

export function playUci(game: Game, uci: string): Move {
  const m = findLegal(game, uci);
  if (!m) throw new Error(`illegal ${uci} in ${toFen(game)}`);
  makeMove(game, m);
  return m;
}

export function playUcis(game: Game, ucis: string[]): void {
  for (const u of ucis) playUci(game, u);
}

export function cloneGame(game: Game): Game {
  return {
    board: game.board.slice(),
    turn: game.turn,
    castling: game.castling,
    ep: game.ep,
    halfmove: game.halfmove,
    fullmove: game.fullmove,
    history: [],
    keys: game.keys.slice(),
    ucis: game.ucis.slice(),
    captureStreak: game.captureStreak,
    quietPlies: game.quietPlies,
    captures: game.captures,
    movers: game.movers.slice(),
    checkHist: game.checkHist.slice(),
    castled: { w: game.castled.w, b: game.castled.b },
    trackKeys: game.trackKeys,
  };
}

export function perft(game: Game, depth: number): number {
  if (depth === 0) return 1;
  const moves = legalMoves(game);
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) {
    makeMove(game, m);
    n += perft(game, depth - 1);
    unmakeMove(game);
  }
  return n;
}

export function perftDivide(game: Game, depth: number): { uci: string; n: number }[] {
  const out: { uci: string; n: number }[] = [];
  for (const m of legalMoves(game)) {
    makeMove(game, m);
    const n = depth === 1 ? 1 : perft(game, depth - 1);
    unmakeMove(game);
    out.push({ uci: moveUci(m), n });
  }
  out.sort((a, b) => a.uci.localeCompare(b.uci));
  return out;
}

const PROMO_NAME: Record<Promo, string> = { q: 'Q', r: 'R', b: 'B', n: 'N' };

/** Short algebraic, disambiguated against `legal` (the position's legal moves). */
export function toSan(game: Game, move: Move, legal: Move[] = legalMoves(game)): string {
  if (move.castle === 'K') return 'O-O';
  if (move.castle === 'Q') return 'O-O-O';
  const piece = game.board[move.from];
  if (!piece) return moveUci(move);
  const capture = Boolean(game.board[move.to] || move.enPassant);
  let san = '';
  if (kindOf(piece) === 'p') {
    if (capture) san += 'abcdefgh'[move.from & 7] + 'x';
    san += sqName(move.to);
    if (move.promotion) san += '=' + PROMO_NAME[move.promotion];
  } else {
    san += piece.toUpperCase();
    const same = legal.filter((m) => {
      if (m.from === move.from && m.to === move.to && m.promotion === move.promotion) return false;
      const p = game.board[m.from];
      return p && kindOf(p) === kindOf(piece) && m.to === move.to && m.promotion === move.promotion;
    });
    if (same.length) {
      const fileClash = same.some((m) => (m.from & 7) === (move.from & 7));
      const rankClash = same.some((m) => (m.from >> 3) === (move.from >> 3));
      if (!fileClash) san += 'abcdefgh'[move.from & 7];
      else if (!rankClash) san += String((move.from >> 3) + 1);
      else san += sqName(move.from);
    }
    if (capture) san += 'x';
    san += sqName(move.to);
  }
  makeMove(game, move);
  const st = status(game);
  unmakeMove(game);
  if (st.kind === 'checkmate') san += '#';
  else if (inCheckAfter(game, move)) san += '+';
  return san;
}

function inCheckAfter(game: Game, move: Move): boolean {
  makeMove(game, move);
  const check = inCheck(game);
  unmakeMove(game);
  return check;
}

/** True when the piece standing on `from` attacks `to` (empty path for sliders). */
export function pieceAttacks(board: (Piece | null)[], from: number, to: number): boolean {
  const p = board[from];
  if (!p || from === to) return false;
  const df = (to & 7) - (from & 7);
  const dr = (to >> 3) - (from >> 3);
  const adf = Math.abs(df);
  const adr = Math.abs(dr);
  const k = kindOf(p);
  if (k === 'n') return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
  if (k === 'k') return adf <= 1 && adr <= 1 && adf + adr > 0;
  if (k === 'p') {
    const dir = colorOf(p) === 'w' ? 1 : -1;
    return dr === dir && adf === 1;
  }
  const diagonal = adf === adr && adf > 0;
  const straight = (df === 0 || dr === 0) && adf + adr > 0;
  if (k === 'b' && !diagonal) return false;
  if (k === 'r' && !straight) return false;
  if (k === 'q' && !diagonal && !straight) return false;
  const stepF = Math.sign(df);
  const stepR = Math.sign(dr);
  let f = (from & 7) + stepF;
  let r = (from >> 3) + stepR;
  const tf = to & 7;
  const tr = to >> 3;
  while (f !== tf || r !== tr) {
    if (board[r * 8 + f]) return false;
    f += stepF;
    r += stepR;
  }
  return true;
}

export function attackedSquares(board: (Piece | null)[], from: number, enemy: Color): number[] {
  const out: number[] = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || colorOf(p) !== enemy) continue;
    if (pieceAttacks(board, from, i)) out.push(i);
  }
  return out;
}

export function attackers(board: (Piece | null)[], sq: number, by: Color): number[] {
  const out: number[] = [];
  const pawn: Piece = by === 'w' ? 'P' : 'p';
  const pawnDr = by === 'w' ? -1 : 1;
  for (const df of [-1, 1]) {
    const from = at(sq, df, pawnDr);
    if (from >= 0 && board[from] === pawn) out.push(from);
  }
  const knight: Piece = by === 'w' ? 'N' : 'n';
  for (const [df, dr] of KNIGHT) {
    const from = at(sq, df, dr);
    if (from >= 0 && board[from] === knight) out.push(from);
  }
  const king: Piece = by === 'w' ? 'K' : 'k';
  for (const [df, dr] of KING) {
    const from = at(sq, df, dr);
    if (from >= 0 && board[from] === king) out.push(from);
  }
  const rook: Piece = by === 'w' ? 'R' : 'r';
  const bishop: Piece = by === 'w' ? 'B' : 'b';
  const queen: Piece = by === 'w' ? 'Q' : 'q';
  const rays: ReadonlyArray<readonly [number, number, 'r' | 'b']> = [
    [1, 0, 'r'], [-1, 0, 'r'], [0, 1, 'r'], [0, -1, 'r'],
    [1, 1, 'b'], [1, -1, 'b'], [-1, 1, 'b'], [-1, -1, 'b'],
  ];
  for (const [df, dr, kind] of rays) {
    let s = sq;
    for (;;) {
      s = at(s, df, dr);
      if (s < 0) break;
      const p = board[s];
      if (!p) continue;
      if (colorOf(p) === by && (kindOf(p) === 'q' || kindOf(p) === kind)) out.push(s);
      break;
    }
  }
  return out;
}

/** Pieces of `color` that stand on a ray between an enemy slider and their own king. */
export function pinnedPieces(board: (Piece | null)[], color: Color): number[] {
  const king = kingSquare(board, color);
  if (king < 0) return [];
  const pins: number[] = [];
  const enemy = opp(color);
  for (const [df, dr] of [...ROOK, ...BISHOP]) {
    let s = king;
    let blocker = -1;
    const diagonal = df !== 0 && dr !== 0;
    for (;;) {
      s = at(s, df, dr);
      if (s < 0) break;
      const p = board[s];
      if (!p) continue;
      if (blocker < 0) {
        if (colorOf(p) !== color) break;
        blocker = s;
        continue;
      }
      if (colorOf(p) === enemy && (kindOf(p) === 'q' || kindOf(p) === (diagonal ? 'b' : 'r'))) pins.push(blocker);
      break;
    }
  }
  return pins;
}

export function isPassedPawn(board: (Piece | null)[], sq: number): boolean {
  const p = board[sq];
  if (!p || kindOf(p) !== 'p') return false;
  const us = colorOf(p);
  const file = sq & 7;
  const rank = sq >> 3;
  const enemy: Piece = us === 'w' ? 'p' : 'P';
  const forward = us === 'w' ? 1 : -1;
  for (let r = rank + forward; r >= 0 && r <= 7; r += forward) {
    for (const f of [file - 1, file, file + 1]) {
      if (f < 0 || f > 7) continue;
      if (board[r * 8 + f] === enemy) return false;
    }
  }
  return true;
}

export function flightSquares(board: (Piece | null)[], kingSq: number): number {
  const color = colorOf(board[kingSq] as Piece);
  let n = 0;
  for (const [df, dr] of KING) {
    const t = at(kingSq, df, dr);
    if (t < 0) continue;
    const occ = board[t];
    if (occ && colorOf(occ) === color) continue;
    if (!isAttacked(board, t, opp(color))) n++;
  }
  return n;
}
