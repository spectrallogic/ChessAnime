import {
  type Game,
  type Move,
  attackedSquares,
  attackers,
  colorOf,
  flightSquares,
  inCheck,
  isPassedPawn,
  kindOf,
  kingSquare,
  legalMoves,
  makeMove,
  material,
  pieceAttacks,
  pieceValue,
  pinnedPieces,
  repetitionCount,
  status,
  unmakeMove,
  type Color,
  type Piece,
} from './chess';
import { isBookLine } from './book';
import { blankInput, type MusicInput } from './music';

export interface ClockSnap {
  enabled: boolean;
  w: number;
  b: number;
}

export interface Reading {
  flags: string[];
  music: MusicInput;
}

function nonKingMaterial(board: (Piece | null)[], color?: Color): number {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || kindOf(p) === 'k') continue;
    if (color && colorOf(p) !== color) continue;
    n += pieceValue(p);
  }
  return n;
}

function counts(board: (Piece | null)[]) {
  let q = 0, r = 0, n = 0, b = 0, p = 0;
  let wb = 0, bb = 0, wq = 0, bq = 0, wr = 0, br = 0;
  for (let i = 0; i < 64; i++) {
    const piece = board[i];
    if (!piece || kindOf(piece) === 'k') continue;
    const k = kindOf(piece);
    if (k === 'q') {
      q++;
      if (colorOf(piece) === 'w') wq++;
      else bq++;
    } else if (k === 'r') {
      r++;
      if (colorOf(piece) === 'w') wr++;
      else br++;
    } else if (k === 'n') n++;
    else if (k === 'b') {
      b++;
      if (colorOf(piece) === 'w') wb++;
      else bb++;
    } else p++;
  }
  return { q, r, n, b, p, wb, bb, wq, bq, wr, br };
}

function bothPassed(board: (Piece | null)[]): boolean {
  let w = false;
  let b = false;
  for (let i = 0; i < 64; i++) {
    if (!isPassedPawn(board, i)) continue;
    const piece = board[i];
    if (!piece) continue;
    if (colorOf(piece) === 'w') w = true;
    else b = true;
  }
  return w && b;
}

function cheapestAttacker(board: (Piece | null)[], sq: number, by: Color): number {
  const list = attackers(board, sq, by);
  let best = 0;
  for (const from of list) {
    const v = pieceValue(board[from]);
    if (v && (best === 0 || v < best)) best = v;
  }
  return best;
}

function hasMateInOne(game: Game): boolean {
  const moves = legalMoves(game);
  for (const m of moves) {
    makeMove(game, m);
    const mate = legalMoves(game).length === 0 && inCheck(game);
    unmakeMove(game);
    if (mate) return true;
  }
  return false;
}

function kingOnBackRank(board: (Piece | null)[], color: Color): boolean {
  const k = kingSquare(board, color);
  if (k < 0) return false;
  const rank = k >> 3;
  const home = color === 'w' ? 0 : 7;
  if (rank !== home) return false;
  if (flightSquares(board, k) > 0) return false;
  const enemy: Color = color === 'w' ? 'b' : 'w';
  for (let file = 0; file < 8; file++) {
    const sq = rank * 8 + file;
    if (attackers(board, sq, enemy).some((from) => {
      const p = board[from];
      return p && (kindOf(p) === 'r' || kindOf(p) === 'q');
    })) return true;
  }
  return false;
}

function queensWatch(board: (Piece | null)[]): boolean {
  let w = -1;
  let b = -1;
  for (let i = 0; i < 64; i++) {
    if (board[i] === 'Q') w = i;
    if (board[i] === 'q') b = i;
  }
  if (w < 0 || b < 0) return false;
  return pieceAttacks(board, w, b);
}

function isOutpost(board: (Piece | null)[], sq: number): boolean {
  const p = board[sq];
  if (!p || kindOf(p) !== 'n') return false;
  const us = colorOf(p);
  const rank = sq >> 3;
  const rel = us === 'w' ? rank : 7 - rank;
  if (rel < 3 || rel > 5) return false;
  const file = sq & 7;
  const supportRank = us === 'w' ? rank - 1 : rank + 1;
  let supported = false;
  const ownPawn: Piece = us === 'w' ? 'P' : 'p';
  const enemyPawn: Piece = us === 'w' ? 'p' : 'P';
  if (supportRank >= 0 && supportRank <= 7) {
    for (const df of [-1, 1]) {
      const f = file + df;
      if (f < 0 || f > 7) continue;
      if (board[supportRank * 8 + f] === ownPawn) supported = true;
    }
  }
  if (!supported) return false;
  const forward = us === 'w' ? 1 : -1;
  for (let r = rank + forward; r >= 0 && r <= 7; r += forward) {
    for (const df of [-1, 1]) {
      const f = file + df;
      if (f < 0 || f > 7) continue;
      if (board[r * 8 + f] === enemyPawn) return false;
    }
  }
  return true;
}

function skewer(board: (Piece | null)[], from: number): boolean {
  const p = board[from];
  if (!p) return false;
  const k = kindOf(p);
  if (k !== 'b' && k !== 'r' && k !== 'q') return false;
  const us = colorOf(p);
  const targets = attackedSquares(board, from, us === 'w' ? 'b' : 'w');
  for (const t of targets) {
    const front = board[t];
    if (!front || pieceValue(front) < 500 && kindOf(front) !== 'k') continue;
    const df = Math.sign((t & 7) - (from & 7));
    const dr = Math.sign((t >> 3) - (from >> 3));
    let f = (t & 7) + df;
    let r = (t >> 3) + dr;
    while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
      const occ = board[r * 8 + f];
      if (occ) {
        if (colorOf(occ) !== us && pieceValue(occ) > 0 && pieceValue(occ) <= pieceValue(front)) return true;
        break;
      }
      f += df;
      r += dr;
    }
  }
  return false;
}

function reverses(uci: string): string {
  return uci.slice(2, 4) + uci.slice(0, 2) + uci.slice(4);
}

export function analyze(before: Game, after: Game, move: Move, clock: ClockSnap = { enabled: false, w: 0, b: 0 }): Reading {
  const mover: Color = before.turn;
  const enemy: Color = mover === 'w' ? 'b' : 'w';
  const music = blankInput();
  const flags = new Set<string>(['story']);
  const st = status(after);
  if (st.kind === 'checkmate') music.phase = 'checkmate';
  else if (st.kind === 'stalemate') music.phase = 'stalemate';
  else if (st.kind === 'fifty') music.phase = 'fifty';
  else if (st.kind === 'repetition') music.phase = 'repetition';
  else if (st.kind === 'insufficient') music.phase = 'insufficient';
  if (music.phase !== 'play') flags.add(music.phase);

  const gaveCheck = after.checkHist[after.checkHist.length - 1] === true;
  music.check = gaveCheck || st.kind === 'check' || st.kind === 'checkmate';
  if (music.check) flags.add('check');

  const enemyKing = kingSquare(after.board, enemy);
  const checkers = enemyKing >= 0 ? attackers(after.board, enemyKing, mover) : [];
  music.doubleCheck = checkers.length >= 2;
  music.discovered = gaveCheck && !checkers.includes(move.to);
  music.smothered = gaveCheck && checkers.some((sq) => kindOf(after.board[sq]!) === 'n') && enemyKing >= 0 && flightSquares(after.board, enemyKing) === 0;
  if (music.doubleCheck) flags.add('doubleCheck');
  if (music.discovered) flags.add('discovered');
  if (music.smothered) flags.add('smothered');

  music.captureStreak = after.captureStreak;
  music.quietPlies = after.quietPlies;
  const captured = Boolean(before.board[move.to] || move.enPassant);
  if (captured) flags.add('capture');
  if (captured && after.captures === 1) {
    music.firstBlood = true;
    flags.add('firstBlood');
  }

  music.queenPromo = move.promotion === 'q';
  music.underPromo = Boolean(move.promotion && move.promotion !== 'q');
  if (music.queenPromo) flags.add('queenPromo');
  if (music.underPromo) flags.add('underPromo');
  if (move.promotion) flags.add('promotion');
  music.enPassant = Boolean(move.enPassant);
  if (music.enPassant) flags.add('enPassant');
  music.castle = move.castle ?? 'none';
  if (move.castle) flags.add('castle');

  const moverPiece = before.board[move.from];
  const capPiece = move.enPassant ? (mover === 'w' ? 'p' : 'P') : before.board[move.to];
  if (moverPiece && capPiece && kindOf(moverPiece) === 'q' && kindOf(capPiece) === 'q') {
    music.queenTrade = true;
    flags.add('queenTrade');
  }

  const targets = attackedSquares(after.board, move.to, enemy);
  const forkTargets = targets.filter((sq) => {
    const p = after.board[sq];
    return p && (kindOf(p) === 'k' || pieceValue(p) >= 100);
  });
  music.fork = forkTargets.length >= 2;
  music.royalFork = forkTargets.some((sq) => kindOf(after.board[sq]!) === 'k') && forkTargets.some((sq) => kindOf(after.board[sq]!) === 'q');
  if (music.fork) flags.add('fork');
  if (music.royalFork) flags.add('royalFork');

  const pinsBefore = pinnedPieces(before.board, enemy).length;
  const pinsAfter = pinnedPieces(after.board, enemy).length;
  music.pin = pinsAfter > pinsBefore;
  if (music.pin) flags.add('pin');
  music.skewer = skewer(after.board, move.to);
  if (music.skewer) flags.add('skewer');

  const pieceVal = moverPiece ? pieceValue(moverPiece) : 0;
  const capVal = capPiece ? pieceValue(capPiece) : 0;
  const hangCost = cheapestAttacker(after.board, move.to, enemy);
  const attacksHigher = targets.some((sq) => pieceValue(after.board[sq]) > pieceVal);
  const deficit = pieceVal - capVal;
  music.sacrifice = hangCost > 0 && deficit > 0 && deficit <= 450 && (gaveCheck || attacksHigher || Boolean(move.promotion));
  if (music.sacrifice) flags.add('sacrifice');

  const beforeMat = material(before.board);
  const afterMat = material(after.board);
  const moverDelta = mover === 'w' ? afterMat - beforeMat : beforeMat - afterMat;
  const beforeScore = mover === 'w' ? beforeMat : -beforeMat;
  const afterScore = mover === 'w' ? afterMat : -afterMat;
  music.blunder = moverDelta <= -300 && !music.sacrifice;
  music.comeback = beforeScore <= -300 && afterScore >= -80;
  if (music.blunder) flags.add('blunder');
  if (music.comeback) flags.add('comeback');

  const loose = targets.find((sq) => {
    const p = after.board[sq];
    return p && pieceValue(p) >= 320 && attackers(after.board, sq, mover).length > 0 && attackers(after.board, sq, enemy).length === 0;
  });
  music.hanging = Boolean(loose);
  if (music.hanging) flags.add('hanging');

  const ourForce = nonKingMaterial(after.board, mover);
  const theirForce = nonKingMaterial(after.board, enemy);
  music.loneKingDanger = (ourForce === 0 && theirForce >= 100) || (theirForce === 0 && ourForce >= 100);
  if (music.loneKingDanger) flags.add('loneKingDanger');

  if (st.kind === 'play' || st.kind === 'check') {
    const reply = legalMoves(after);
    music.nearStalemate = !inCheck(after) && reply.length > 0 && reply.length <= 2;
    music.mateInOne = hasMateInOne(after);
  }
  if (music.nearStalemate) flags.add('nearStalemate');
  if (music.mateInOne) flags.add('mateInOne');

  const moverMs = mover === 'w' ? clock.w : clock.b;
  music.timePressure = clock.enabled && moverMs > 0 && moverMs < 30_000;
  if (music.timePressure) flags.add('time');

  music.openingBook = isBookLine(after.ucis);
  if (music.openingBook) flags.add('opening');
  if (after.ucis.length <= 16) flags.add('opening');
  else if (nonKingMaterial(after.board) < 2400) flags.add('endgame');
  else flags.add('midgame');

  music.development = after.ucis.length <= 16 && Boolean(moverPiece && (kindOf(moverPiece) === 'n' || kindOf(moverPiece) === 'b')) && (move.from >> 3) === (mover === 'w' ? 0 : 7);
  if (music.development) flags.add('development');

  const toNameFile = move.to & 7;
  const toRank = move.to >> 3;
  music.center = Boolean(moverPiece && kindOf(moverPiece) === 'p' && (toNameFile === 3 || toNameFile === 4) && (toRank === 3 || toRank === 4));
  if (music.center) flags.add('center');

  music.endgameRace = bothPassed(after.board) && nonKingMaterial(after.board) <= 2800;
  if (music.endgameRace) flags.add('endgameRace');
  music.passedPawn = isPassedPawn(after.board, move.to);
  if (music.passedPawn) flags.add('passedPawn');

  const c = counts(after.board);
  music.queensTension = queensWatch(after.board);
  if (music.queensTension) flags.add('queens');
  music.rookEndgame = c.q === 0 && c.n === 0 && c.b === 0 && c.r > 0;
  music.minorEndgame = c.q === 0 && c.r === 0 && (c.n + c.b) > 0;
  if (music.rookEndgame) flags.add('rookEnd');
  if (music.minorEndgame) flags.add('minorEnd');
  music.bishopPair = (c.wb >= 2 && c.bb < 2) || (c.bb >= 2 && c.wb < 2);
  if (music.bishopPair) flags.add('bishopPair');
  music.outpost = isOutpost(after.board, move.to);
  if (music.outpost) flags.add('outpost');

  music.oppositeCastle = Boolean(after.castled.w && after.castled.b && after.castled.w !== after.castled.b);
  if (music.oppositeCastle) flags.add('oppositeCastle');

  const recentChecks = after.checkHist.slice(-6);
  music.kingHunt = recentChecks.filter(Boolean).length >= 3;
  music.perpetual = music.kingHunt && after.quietPlies >= 4;
  if (music.kingHunt) flags.add('kingHunt');
  if (music.perpetual) flags.add('perpetual');

  music.backRank = kingOnBackRank(after.board, enemy);
  if (music.backRank) flags.add('backRank');

  music.fiftyTension = after.halfmove >= 80 && after.halfmove < 100;
  music.repetitionTension = repetitionCount(after) === 2;
  if (music.fiftyTension) flags.add('fifty');
  if (music.repetitionTension) flags.add('repetition');

  const window = after.ucis.slice(-6);
  let reversals = 0;
  for (let i = 0; i < window.length; i++) {
    const rev = reverses(window[i]!);
    if (window.slice(0, i).some((u) => u.slice(0, 4) === rev.slice(0, 4) && u.slice(0, 4) === window[i]!.slice(2, 4) + window[i]!.slice(0, 2))) reversals++;
  }
  music.shuffling = after.quietPlies >= 6 && reversals >= 2;
  music.longQuiet = after.quietPlies >= 10 && !music.check;
  if (music.shuffling) flags.add('shuffle');
  if (music.longQuiet) flags.add('quiet');

  const last4 = after.movers.slice(-4);
  const kingWindow = after.ucis.slice(-4);
  let kingRev = 0;
  for (let i = 0; i < kingWindow.length; i++) {
    const rev = reverses(kingWindow[i]!);
    if (kingWindow.slice(0, i).some((u) => u.slice(0, 4) === rev.slice(0, 4))) kingRev++;
  }
  music.kingDance = last4.length === 4 && last4.every((m) => m === 'k') && kingRev >= 1;
  if (music.kingDance) flags.add('kingDance');

  if (after.ucis.length < 12 && moverPiece && kindOf(moverPiece) === 'p') {
    const pawnSq = move.to;
    const attacked = attackers(after.board, pawnSq, enemy).length > 0;
    const defended = attackers(after.board, pawnSq, mover).length > 0;
    music.gambit = attacked && !defended && !captured;
    if (music.gambit) flags.add('gambit');
  }

  if (music.phase === 'play' && !music.check && after.quietPlies >= 8) flags.add('quiet');
  flags.add(mover === 'w' ? 'white' : 'black');
  return { flags: [...flags], music };
}
