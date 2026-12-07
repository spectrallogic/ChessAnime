import assert from 'node:assert/strict';
import {
  START_FEN,
  loadFen,
  toFen,
  perft,
  perftDivide,
  playUci,
  playUcis,
  status,
  legalMoves,
  moveUci,
  newGame,
  insufficientMaterial,
  repetitionCount,
  toSan,
  type Game,
} from './chess';

let passed = 0;
function check(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok  ${name}`);
}

function fresh(fen: string): Game {
  const g = loadFen(fen);
  g.trackKeys = false;
  return g;
}

function expectPerft(name: string, fen: string, depth: number, nodes: number): void {
  check(name, () => {
    const g = fresh(fen);
    const before = toFen(g);
    const n = perft(g, depth);
    if (n !== nodes) {
      const rows = perftDivide(g, depth).map((r) => `${r.uci} ${r.n}`).join('\n');
      assert.equal(n, nodes, `${name}\n${rows}`);
    }
    assert.equal(toFen(g), before, `${name} mutated the board`);
  });
}

expectPerft('start d1', START_FEN, 1, 20);
expectPerft('start d2', START_FEN, 2, 400);
expectPerft('start d3', START_FEN, 3, 8902);

const KIWI = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
expectPerft('kiwipete d1', KIWI, 1, 48);
expectPerft('kiwipete d2', KIWI, 2, 2039);
expectPerft('kiwipete d3', KIWI, 3, 97862);

const POS3 = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1';
expectPerft('pos3 d1', POS3, 1, 14);
expectPerft('pos3 d2', POS3, 2, 191);
expectPerft('pos3 d3', POS3, 3, 2812);

const POS4 = 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1';
expectPerft('pos4 d1', POS4, 1, 6);
expectPerft('pos4 d2', POS4, 2, 264);
expectPerft('pos4 d3', POS4, 3, 9467);

const POS5 = 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8';
expectPerft('pos5 d1', POS5, 1, 44);
expectPerft('pos5 d2', POS5, 2, 1486);
expectPerft('pos5 d3', POS5, 3, 62379);

check('castling both sides, blocked through check', () => {
  const open = fresh('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const ucis = legalMoves(open).map(moveUci);
  assert.ok(ucis.includes('e1g1'));
  assert.ok(ucis.includes('e1c1'));
  const through = fresh('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1');
  const u2 = legalMoves(through).map(moveUci);
  assert.ok(!u2.includes('e1g1'), 'kingside through check');
  assert.ok(u2.includes('e1c1'));
  const queenSide = fresh('4k3/8/8/8/8/8/3r4/R3K2R w KQ - 0 1');
  const u3 = legalMoves(queenSide).map(moveUci);
  assert.ok(u3.includes('e1g1'));
  assert.ok(!u3.includes('e1c1'), 'queenside through check');
  const checked = fresh('4k3/8/8/8/8/4r3/8/R3K2R w KQ - 0 1');
  const u4 = legalMoves(checked).map(moveUci);
  assert.ok(!u4.includes('e1g1') && !u4.includes('e1c1'));
});

check('en passant capture and legality', () => {
  const g = fresh('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2');
  // white pawn is on e4, black just played d5 — ep square d6, but the white pawn is not on d5's neighbor rank correctly?
  // This FEN is a bit artificial. Build it with moves instead.
  const game = newGame();
  playUcis(game, ['e2e4', 'd7d5']);
  // black played d5, white to move, ep on d6. White has no pawn that can take.
  assert.equal(status(game).kind === 'check' || status(game).kind === 'play', true);
  const after = newGame();
  playUcis(after, ['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  const ep = legalMoves(after).map(moveUci);
  assert.ok(ep.includes('e5d6'), ep.join(','));
  playUci(after, 'e5d6');
  assert.equal(after.board[27], null); // d5 captured (d5 = 3+4*8 = 35? )
  // d-file = 3. rank 5 = index 4, sq = 4*8+3 = 35. rank 4 (0-index 3) is empty? pawn moved to d6.
  assert.equal(after.board[35], null, 'captured pawn removed');
  assert.equal(after.board[43]?.toLowerCase(), 'p'); // d6 = 5*8+3 = 43
});

check('pinned knight cannot move', () => {
  const g = fresh('4r3/8/8/8/8/8/4N3/4K3 w - - 0 1');
  const fromKnight = legalMoves(g).filter((m) => m.from === 12); // e2 = 1*8+4 = 12
  assert.equal(fromKnight.length, 0);
});

check('promotion choice is four moves', () => {
  const g = fresh('8/P7/8/8/8/8/8/4K2k w - - 0 1');
  const promos = legalMoves(g).filter((m) => m.from === 48).map(moveUci); // a7 = 6*8+0 = 48
  assert.deepEqual(promos.sort(), ['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r']);
});

check('fools mate and scholars mate', () => {
  const fool = newGame();
  playUcis(fool, ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  const st = status(fool);
  assert.equal(st.kind, 'checkmate');
  assert.equal(st.winner, 'b');
  const scholar = newGame();
  playUcis(scholar, ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7']);
  const st2 = status(scholar);
  assert.equal(st2.kind, 'checkmate');
  assert.equal(st2.winner, 'w');
});

check('stalemate', () => {
  const g = loadFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(status(g).kind, 'stalemate');
});

check('threefold repetition', () => {
  const g = newGame();
  playUcis(g, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']);
  assert.ok(repetitionCount(g) >= 3);
  assert.equal(status(g).kind, 'repetition');
});

check('fifty-move rule', () => {
  const g = loadFen('4k3/8/8/8/8/8/8/4K1N1 w - - 99 70');
  playUci(g, 'g1f3');
  assert.equal(g.halfmove, 100);
  assert.equal(status(g).kind, 'fifty');
  const pawn = loadFen('4k3/8/8/8/8/8/P7/4K3 w - - 99 70');
  playUci(pawn, 'a2a3');
  assert.equal(pawn.halfmove, 0);
  assert.notEqual(status(pawn).kind, 'fifty');
});

check('insufficient material', () => {
  assert.equal(status(loadFen('8/8/8/4k3/8/8/8/4K3 w - - 0 1')).kind, 'insufficient');
  assert.equal(status(loadFen('8/8/8/4k3/8/8/8/4KB2 w - - 0 1')).kind, 'insufficient');
  assert.equal(status(loadFen('8/8/8/4k3/8/8/8/4KN2 w - - 0 1')).kind, 'insufficient');
  // f1 bishop is light; c2 bishop is light.
  assert.equal(status(loadFen('8/8/8/4k3/8/8/2b5/4KB2 w - - 0 1')).kind, 'insufficient');
  // c3 bishop is dark, f1 is light — opposite bishops can mate.
  assert.notEqual(status(loadFen('8/8/8/4k3/8/2b5/8/4KB2 w - - 0 1')).kind, 'insufficient');
  assert.equal(insufficientMaterial(loadFen('8/8/8/4k3/8/8/8/4KNN1 w - - 0 1').board), false);
  assert.notEqual(status(loadFen('8/8/8/4k3/8/8/8/4KBNp w - - 0 1')).kind, 'insufficient');
});

check('san of scholars mate', () => {
  const g = newGame();
  const sans: string[] = [];
  for (const u of ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7']) {
    const m = legalMoves(g).find((mv) => moveUci(mv) === u)!;
    sans.push(toSan(g, m));
    playUci(g, u);
  }
  assert.deepEqual(sans, ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#']);
});

check('check is reported', () => {
  const g = newGame();
  playUcis(g, ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6']);
  // not check yet
  assert.equal(status(g).kind, 'play');
  playUci(g, 'h5f7');
  assert.equal(status(g).kind, 'checkmate');
});

import { search } from './ai';
import { MUSIC_RULES, blankInput, selectMusic } from './music';
import { CUTSCENES, cutsceneDue, libraryStats, pickCutscene } from './cutscenes';
import { briefFromFacts, duelCopy, duelDuration, shouldPlayDuel, type MoveFacts } from './duel';
import { FIGHTER_SPEC, fighterAssetPaths } from './fighters';
import { warmDarkPixels } from './artpack';
import { choreograph, durationOf, fightScript, sampleActor } from './choreo';
import { normalizeManifest } from './artpack';
import { readFileSync } from 'node:fs';
import { mulberry32 } from './rng';
import { freshNet, reduceNet } from './protocol';
import { allowImpact } from './safety';
import { ROSTER } from './roster';
import { normalizeRoom, isCompleteRoom, prettyCode } from './roomcode';
import { analyze } from './tactics';
import { cloneGame } from './chess';

check('music rules each have a sample that selects them', () => {
  for (const rule of MUSIC_RULES) {
    const mix = selectMusic({ ...blankInput(), ...rule.sample });
    assert.equal(mix.id, rule.id, rule.id);
  }
  assert.ok(MUSIC_RULES.length >= 40);
});

check('capture tone fades and storms stack', () => {
  const fresh = selectMusic({ ...blankInput(), captureStreak: 1, quietPlies: 0 });
  const echo = selectMusic({ ...blankInput(), captureStreak: 2, quietPlies: 3 });
  const storm = selectMusic({ ...blankInput(), captureStreak: 4, quietPlies: 0 });
  const quiet = selectMusic({ ...blankInput(), shuffling: true, quietPlies: 8 });
  const scare = selectMusic({ ...blankInput(), loneKingDanger: true });
  const omg = selectMusic({ ...blankInput(), queenPromo: true, captureStreak: 4 });
  assert.equal(fresh.id, 'capture');
  assert.ok(echo.gains.tension < fresh.gains.tension);
  assert.equal(storm.motif, 'mountain');
  assert.ok(storm.intensity > fresh.intensity);
  assert.equal(quiet.motif, 'elevator');
  assert.equal(scare.motif, 'mars');
  assert.equal(omg.id, 'queen-promo');
  assert.equal(omg.motif, 'fanfare');
});

check('opening move is theory, not a fake back-rank scare', () => {
  const before = newGame();
  const after = cloneGame(before);
  playUci(after, 'e2e4');
  const reading = analyze(before, after, { from: 12, to: 28 });
  assert.ok(reading.flags.includes('center'));
  assert.ok(reading.flags.includes('opening'));
  assert.equal(reading.music.openingBook, true);
  assert.equal(selectMusic(reading.music).id, 'opening-book');
});

check('castling and queen promotion feed the score', () => {
  const game = newGame();
  playUcis(game, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6']);
  const before = cloneGame(game);
  playUci(game, 'e1g1');
  const reading = analyze(before, game, { from: 4, to: 6, castle: 'K' });
  assert.equal(reading.music.castle, 'K');
  const promo = loadFen('8/P7/8/8/8/8/8/4K2k w - - 0 1');
  const pre = cloneGame(promo);
  playUci(promo, 'a7a8q');
  const queen = analyze(pre, promo, { from: 48, to: 56, promotion: 'q' });
  assert.equal(selectMusic(queen.music).id, 'queen-promo');
});

check('engine finds scholar mate in one', () => {
  const game = newGame();
  playUcis(game, ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6']);
  const found = search(game, { depth: 2, ms: 1500, randomness: 0, blunder: 0, rnd: () => 0.3 });
  assert.equal(found.uci, 'h5f7');
});

check('cutscene library shape and frequency', () => {
  const stats = libraryStats();
  assert.ok(stats.total >= 100, `total ${stats.total}`);
  assert.ok(stats.rare >= 50, `rare ${stats.rare}`);
  assert.ok(stats.humorRatio >= 0.4, `humor ${stats.humorRatio}`);
  const ids = new Set(CUTSCENES.map((s) => s.id));
  assert.equal(ids.size, CUTSCENES.length);
  assert.ok(CUTSCENES.every((s) => s.panels.length >= 2 && s.tags.includes('story')));
  const rng = mulberry32(3);
  let last = 0;
  const gaps: number[] = [];
  for (let ply = 1; ply <= 500; ply++) {
    if (cutsceneDue({ frequency: 'normal', ply, lastPly: last, rng })) {
      gaps.push(ply - last);
      last = ply;
    }
  }
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  assert.ok(mean >= 3 && mean <= 4.2, `mean gap ${mean}`);
  assert.equal(cutsceneDue({ frequency: 'off', ply: 10, lastPly: 0, rng: () => 1 }), false);
});

check('rare scenes show up about once every 10–20 games', () => {
  const games = 300;
  const rareIds = CUTSCENES.filter((s) => s.rarity === 'rare').map((s) => s.id);
  const seen: Record<string, number> = {};
  for (const id of rareIds) seen[id] = 0;
  for (let g = 0; g < games; g++) {
    const rng = mulberry32(1000 + g);
    let last = 0;
    const recent: string[] = [];
    const hit = new Set<string>();
    for (let ply = 1; ply <= 40; ply++) {
      if (!cutsceneDue({ frequency: 'normal', ply, lastPly: last, rng })) continue;
      last = ply;
      const scene = pickCutscene(['story'], rng, recent);
      recent.push(scene.id);
      if (recent.length > 8) recent.shift();
      hit.add(scene.id);
    }
    for (const id of hit) if (seen[id] !== undefined) seen[id]!++;
  }
  const rates = rareIds.map((id) => seen[id]! / games).sort((a, b) => a - b);
  const median = rates[Math.floor(rates.length / 2)]!;
  assert.ok(median >= 1 / 20 && median <= 1 / 9, `median ${median}`);
  assert.ok(rates[0]! >= 1 / 45, `rarest ${rates[0]}`);
  assert.ok(rates[rates.length - 1]! <= 1 / 8, `hottest ${rates[rates.length - 1]}`);
});

check('multiplayer messages', () => {
  let state = freshNet();
  let step = reduceNet(state, { t: 'start', hostWhite: true, arena: 'shrine', timed: false, baseMs: 600000, name: 'Dawn' }, 'guest');
  assert.equal(step.error, 'only the host starts');
  step = reduceNet(state, { t: 'start', hostWhite: false, arena: 'dojo', timed: true, baseMs: 600000, name: 'Dawn' }, 'host');
  state = step.state;
  assert.equal(state.started, true);
  assert.equal(state.hostWhite, false);
  step = reduceNet(state, { t: 'move', uci: 'e2e4', ply: 0 }, 'host');
  assert.ok(step.error);
  step = reduceNet(state, { t: 'move', uci: 'e2e4', ply: 0 }, 'guest');
  state = step.state;
  assert.deepEqual(state.ucis, ['e2e4']);
  step = reduceNet(state, { t: 'move', uci: 'e2e5', ply: 1 }, 'host');
  assert.equal(step.error, 'illegal move');
  step = reduceNet(state, { t: 'move', uci: 'e7e5', ply: 0 }, 'host');
  assert.equal(step.error, 'ply mismatch');
  step = reduceNet(state, { t: 'move', uci: 'e7e5', ply: 1 }, 'host');
  state = step.state;
  assert.equal(state.ucis.length, 2);
  step = reduceNet(state, { t: 'resign' }, 'guest');
  assert.equal(step.state.result, 'resign-guest');
  const live = freshNet();
  let begun = reduceNet(live, { t: 'start', hostWhite: true, arena: 'nave', timed: false, baseMs: 1, name: 'Dawn' }, 'host').state;
  begun = reduceNet(begun, { t: 'draw', kind: 'offer' }, 'host').state;
  const agreed = reduceNet(begun, { t: 'draw', kind: 'accept' }, 'guest');
  assert.equal(agreed.state.result, 'draw');
  const bad = reduceNet(begun, { t: 'state', ucis: ['e2e9'] }, 'host');
  assert.equal(bad.error, 'bad state');
  const synced = reduceNet(begun, { t: 'state', ucis: ['e2e4', 'e7e5'] }, 'host');
  assert.deepEqual(synced.state.ucis, ['e2e4', 'e7e5']);
  const guestRewrite = reduceNet(begun, { t: 'state', ucis: ['e2e4'] }, 'guest');
  assert.equal(guestRewrite.error, 'guest cannot rewrite the game');
});

check('room codes and flash budget', () => {
  assert.equal(normalizeRoom('https://spectrallogic.github.io/ChessAnime/?room=canab2kq'), 'canab2kq');
  assert.equal(prettyCode('canab2kq'), 'AB2-KQ');
  assert.equal(isCompleteRoom('canab2k'), false);
  assert.equal(isCompleteRoom('canab2kq'), true);
  assert.equal(allowImpact({ reduce: true, now: 1000, last: 0, area: 0.02 }), false);
  assert.equal(allowImpact({ reduce: false, now: 1000, last: 0, area: 0.5 }), false);
  assert.equal(allowImpact({ reduce: false, now: 500, last: 200, area: 0.02 }), false);
  assert.equal(allowImpact({ reduce: false, now: 1000, last: 200, area: 0.02 }), true);
});

check('every cutscene is a moving choreography', () => {
  for (const scene of CUTSCENES) {
    const beats = choreograph(scene);
    assert.ok(beats.length >= 4, scene.id);
    const end = durationOf(beats);
    assert.ok(end >= 3.5, `${scene.id} ${end}`);
    let minX = 1;
    let maxX = 0;
    for (const beat of beats) {
      minX = Math.min(minX, beat.x0, beat.x1);
      maxX = Math.max(maxX, beat.x0, beat.x1);
      const travels = Math.abs(beat.x1 - beat.x0) >= 0.03 || beat.hop >= 0.05 || beat.squash >= 0.05;
      assert.ok(travels, scene.id);
    }
    assert.ok(maxX - minX > 0.4, scene.id);
    const left = sampleActor(beats, 0, 0.4);
    const later = sampleActor(beats, 0, Math.min(end - 0.05, 2.4));
    assert.ok(Math.abs(later.x - left.x) > 0.02 || later.act !== left.act, scene.id);
    if (scene.humor) assert.ok(beats.some((beat) => beat.squash >= 0.4), scene.id);
  }
});

check('each piece type has four fight choreographies', () => {
  for (const type of ['P', 'N', 'B', 'R', 'Q', 'K']) {
    const scripts = (['rush', 'arc', 'leap', 'gag'] as const).map((kind) => fightScript(type, kind));
    const dumps = new Set(scripts.map((script) => JSON.stringify(script)));
    assert.equal(dumps.size, 4, type);
    for (const script of scripts) {
      assert.ok(script.some((beat) => beat.actA === 'attack' || beat.actA === 'dash'), type);
      assert.ok(script.some((beat) => beat.actD === 'hit' || beat.actD === 'knockback'), type);
      assert.ok(script.some((beat) => Math.abs(beat.ax1 - beat.ax0) > 0.05), type);
    }
  }
});

check('art manifest matches the generated pack', () => {
  const raw = JSON.parse(readFileSync(new URL('../assets/gen/manifest.json', import.meta.url), 'utf8')) as unknown;
  const manifest = normalizeManifest(raw);
  assert.ok(manifest);
  assert.equal(manifest?.characters.length, 12);
  const aiko = manifest?.characters.find((who) => who.id === 'aiko');
  assert.equal(aiko?.piece, 'P');
  assert.equal(aiko?.sheets.run?.frames, 6);
  assert.equal(aiko?.sheets.attack?.frameW, 128);
  assert.equal(manifest?.backgrounds.length, 12);
  assert.ok(manifest?.backgrounds.some((bg) => bg.comedic && bg.portrait));
  assert.equal(manifest?.fx.slash?.blend, 'lighter');
  assert.equal(Object.keys(manifest?.pieces ?? {}).length, 12);
  assert.equal(manifest?.board?.squares.size, 64);
  assert.equal(normalizeManifest({ characters: {} }), null);
});

check('every piece has four fight styles', () => {
  assert.equal(ROSTER.length, 12);
  for (const c of ROSTER) {
    assert.ok(c.styles.length >= 4, c.name);
    const kinds = new Set(c.styles.map((s) => s.kind));
    assert.ok(kinds.has('rush') && kinds.has('arc') && kinds.has('leap') && kinds.has('gag'), c.name);
  }
});

check('duels follow the move and stay inside 3 to 6 seconds', () => {
  const pawnQueen = briefFromFacts({
    san: 'exd5', fromSq: 'e4', toSq: 'd5', mover: 'P', defender: 'q', become: null,
    enPassant: false, castle: null, check: false, mate: false,
  });
  assert.ok(pawnQueen);
  assert.equal(pawnQueen?.id, 'cap:P:q');
  const copy = duelCopy(pawnQueen!);
  assert.equal(copy.versus, 'PAWN vs QUEEN');
  assert.equal(copy.banner, 'WHITE PAWN takes BLACK QUEEN');
  assert.equal(copy.notation, 'exd5');
  assert.equal(copy.squares, 'e4 to d5');
  assert.ok(copy.duration >= 3 && copy.duration <= 6);

  const ep = briefFromFacts({
    san: 'exd6', fromSq: 'e5', toSq: 'd6', mover: 'P', defender: 'p', become: null,
    enPassant: true, castle: null, check: false, mate: false,
  })!;
  assert.equal(duelCopy(ep).tag, 'EN PASSANT');
  assert.match(duelCopy(ep).banner, /WHITE PAWN takes BLACK PAWN/);

  const promo = briefFromFacts({
    san: 'e8=Q', fromSq: 'e7', toSq: 'e8', mover: 'P', defender: null, become: 'Q',
    enPassant: false, castle: null, check: false, mate: false,
  })!;
  assert.equal(promo.kind, 'promo');
  assert.match(duelCopy(promo).banner, /promotes to QUEEN/);
  assert.equal(duelCopy(promo).finisher, 'PROMOTED');

  const capPromo = briefFromFacts({
    san: 'exd8=Q', fromSq: 'e7', toSq: 'd8', mover: 'P', defender: 'n', become: 'Q',
    enPassant: false, castle: null, check: true, mate: false,
  })!;
  assert.equal(capPromo.kind, 'capture');
  assert.match(duelCopy(capPromo).tag, /PROMOTES TO QUEEN/);

  const castle = briefFromFacts({
    san: 'O-O', fromSq: 'e1', toSq: 'g1', mover: 'K', defender: null, become: null,
    enPassant: false, castle: 'K', check: false, mate: false,
  })!;
  assert.equal(castle.kind, 'castle');
  assert.equal(duelCopy(castle).banner, 'WHITE CASTLES KINGSIDE');
  assert.equal(duelCopy(castle).notation, 'O-O');

  const mate = briefFromFacts({
    san: 'Qxf7#', fromSq: 'h5', toSq: 'f7', mover: 'Q', defender: 'p', become: null,
    enPassant: false, castle: null, check: true, mate: true,
  })!;
  assert.equal(duelCopy(mate).finisher, 'CHECKMATE');

  const check = briefFromFacts({
    san: 'Nf6+', fromSq: 'g4', toSq: 'f6', mover: 'N', defender: null, become: null,
    enPassant: false, castle: null, check: true, mate: false,
  })!;
  assert.equal(check.kind, 'check');
  assert.equal(duelCopy(check).finisher, 'CHECK');
  assert.match(duelCopy(check).banner, /WHITE KNIGHT checks BLACK KING/);

  const quiet = briefFromFacts({
    san: 'e4', fromSq: 'e2', toSq: 'e4', mover: 'P', defender: null, become: null,
    enPassant: false, castle: null, check: false, mate: false,
  });
  assert.equal(quiet, null);

  for (const brief of [pawnQueen!, ep, promo, castle, mate, check]) {
    const seconds = duelDuration(brief);
    assert.ok(seconds >= 3 && seconds <= 6, `${brief.id} ${seconds}`);
  }

  const facts: MoveFacts = {
    san: 'exd5', fromSq: 'e4', toSq: 'd5', mover: 'P', defender: 'q', become: null,
    enPassant: false, castle: null, check: false, mate: false,
  };
  assert.equal(shouldPlayDuel({ frequency: 'off', ply: 8, lastPly: 0, rng: () => 0, facts }), null);
  assert.equal(shouldPlayDuel({ frequency: 'normal', ply: 2, lastPly: 0, rng: () => 0, facts }), null);
  assert.ok(shouldPlayDuel({ frequency: 'normal', ply: 4, lastPly: 0, rng: () => 0, facts }));
  assert.equal(shouldPlayDuel({
    frequency: 'often', ply: 6, lastPly: 0, rng: () => 0,
    facts: { ...facts, san: 'e4', defender: null, fromSq: 'e2', toSq: 'e4' },
  }), null);
});

check('fighter pack matches the drop-in contract', () => {
  const paths = fighterAssetPaths();
  assert.equal(paths.length, 60);
  assert.ok(paths.includes('assets/gen/fighters/white_pawn_portrait.png'));
  assert.ok(paths.includes('assets/gen/fighters/black_queen_ko.png'));
  assert.equal(FIGHTER_SPEC.portrait.width, 384);
  assert.equal(FIGHTER_SPEC.portrait.height, 384);
  assert.equal(FIGHTER_SPEC.pose.width, 320);
  assert.equal(FIGHTER_SPEC.pose.height, 320);
  for (const rel of paths) {
    const file = new URL(`../${rel}`, import.meta.url);
    const buf = readFileSync(file);
    assert.equal(buf.readUInt32BE(16), rel.endsWith('_portrait.png') ? 384 : 320, rel);
    assert.equal(buf.readUInt32BE(20), rel.endsWith('_portrait.png') ? 384 : 320, rel);
  }
  for (const bg of ['bg_versus.png', 'bg_arena_throne.png', 'bg_arena_board.png', 'bg_arena_rooftop.png']) {
    const buf = readFileSync(new URL(`../assets/gen/fighters/${bg}`, import.meta.url));
    assert.equal(buf.readUInt32BE(16), 1280, bg);
    assert.equal(buf.readUInt32BE(20), 720, bg);
  }
});

check('dark squares warm up so they are not black', () => {
  const data = new Uint8ClampedArray([8, 4, 17, 255, 144, 127, 143, 255]);
  warmDarkPixels(data);
  assert.ok(data[0]! > 70, `lifted red ${data[0]}`);
  assert.ok(data[0]! > data[2]!, 'warm, more red than blue');
  assert.ok(data[0]! < 210, 'still a dark square');
  assert.equal(data[3], 255);
});

console.log(`\n${passed} checks passed`);
