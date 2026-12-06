/** Adaptive score selection. Playback lives in audio.ts; this module is pure. */

export type MotifId =
  | 'air'
  | 'spring'
  | 'fate'
  | 'mountain'
  | 'mars'
  | 'aquarium'
  | 'promenade'
  | 'macabre'
  | 'elevator'
  | 'fanfare'
  | 'comic';

export type Stem = 'bass' | 'harmony' | 'melody' | 'pulse' | 'tension' | 'brass' | 'scare' | 'elevator' | 'fanfare';

export type StemGains = Record<Stem, number>;

export interface MusicInput {
  phase: 'play' | 'checkmate' | 'stalemate' | 'fifty' | 'repetition' | 'insufficient';
  check: boolean;
  doubleCheck: boolean;
  mateInOne: boolean;
  loneKingDanger: boolean;
  smothered: boolean;
  captureStreak: number;
  quietPlies: number;
  queenPromo: boolean;
  underPromo: boolean;
  fork: boolean;
  royalFork: boolean;
  pin: boolean;
  skewer: boolean;
  sacrifice: boolean;
  discovered: boolean;
  castle: 'none' | 'K' | 'Q';
  oppositeCastle: boolean;
  openingBook: boolean;
  endgameRace: boolean;
  blunder: boolean;
  comeback: boolean;
  timePressure: boolean;
  nearStalemate: boolean;
  queenTrade: boolean;
  enPassant: boolean;
  kingHunt: boolean;
  backRank: boolean;
  hanging: boolean;
  passedPawn: boolean;
  gambit: boolean;
  fiftyTension: boolean;
  repetitionTension: boolean;
  shuffling: boolean;
  longQuiet: boolean;
  queensTension: boolean;
  rookEndgame: boolean;
  minorEndgame: boolean;
  bishopPair: boolean;
  outpost: boolean;
  development: boolean;
  center: boolean;
  firstBlood: boolean;
  perpetual: boolean;
  kingDance: boolean;
}

export interface MusicMix {
  id: string;
  title: string;
  /** One sentence for the README and the on-screen banner. */
  blurb: string;
  motif: MotifId;
  intensity: number;
  tempo: number;
  gains: StemGains;
}

export function blankInput(): MusicInput {
  return {
    phase: 'play',
    check: false,
    doubleCheck: false,
    mateInOne: false,
    loneKingDanger: false,
    smothered: false,
    captureStreak: 0,
    quietPlies: 0,
    queenPromo: false,
    underPromo: false,
    fork: false,
    royalFork: false,
    pin: false,
    skewer: false,
    sacrifice: false,
    discovered: false,
    castle: 'none',
    oppositeCastle: false,
    openingBook: false,
    endgameRace: false,
    blunder: false,
    comeback: false,
    timePressure: false,
    nearStalemate: false,
    queenTrade: false,
    enPassant: false,
    kingHunt: false,
    backRank: false,
    hanging: false,
    passedPawn: false,
    gambit: false,
    fiftyTension: false,
    repetitionTension: false,
    shuffling: false,
    longQuiet: false,
    queensTension: false,
    rookEndgame: false,
    minorEndgame: false,
    bishopPair: false,
    outpost: false,
    development: false,
    center: false,
    firstBlood: false,
    perpetual: false,
    kingDance: false,
  };
}

interface Rule {
  id: string;
  title: string;
  blurb: string;
  motif: MotifId;
  intensity: number;
  tempo: number;
  gains: StemGains;
  when: (i: MusicInput) => boolean;
  /** Partial input that should select this rule and no earlier one. */
  sample: Partial<MusicInput>;
}

const g = (partial: Partial<StemGains>): StemGains => ({
  bass: 0.35,
  harmony: 0.4,
  melody: 0.45,
  pulse: 0.15,
  tension: 0.05,
  brass: 0.05,
  scare: 0,
  elevator: 0,
  fanfare: 0,
  ...partial,
});

export const MUSIC_RULES: readonly Rule[] = [
  { id: 'checkmate', title: 'Checkmate', blurb: 'The duel is over. A short triumphant cadence, then the hall exhales.', motif: 'fanfare', intensity: 1, tempo: 96, gains: g({ fanfare: 0.9, brass: 0.7, melody: 0.3, tension: 0.2, pulse: 0.4 }), when: (i) => i.phase === 'checkmate', sample: { phase: 'checkmate' } },
  { id: 'stalemate', title: 'Stalemate', blurb: 'Nobody wins. The orchestra shrugs and plays a puzzled comic cadence.', motif: 'comic', intensity: 0.4, tempo: 84, gains: g({ melody: 0.55, harmony: 0.35, pulse: 0.2, elevator: 0.15 }), when: (i) => i.phase === 'stalemate', sample: { phase: 'stalemate' } },
  { id: 'fifty-draw', title: 'Fifty-move draw', blurb: 'The long walk ends. Strings thin out into a tired cadence.', motif: 'aquarium', intensity: 0.25, tempo: 60, gains: g({ melody: 0.3, harmony: 0.45, bass: 0.2, tension: 0.1 }), when: (i) => i.phase === 'fifty', sample: { phase: 'fifty' } },
  { id: 'repetition-draw', title: 'Threefold draw', blurb: 'The same scene three times. The motif loops and then gently stops.', motif: 'air', intensity: 0.3, tempo: 72, gains: g({ melody: 0.4, harmony: 0.5, elevator: 0.2 }), when: (i) => i.phase === 'repetition', sample: { phase: 'repetition' } },
  { id: 'insufficient-draw', title: 'Insufficient material', blurb: 'Not enough left to fight. A soft open fifth, then quiet.', motif: 'aquarium', intensity: 0.2, tempo: 56, gains: g({ harmony: 0.55, melody: 0.2, bass: 0.25 }), when: (i) => i.phase === 'insufficient', sample: { phase: 'insufficient' } },
  { id: 'queen-promo', title: 'Queen promotion', blurb: 'A pawn becomes a queen. Fanfare: it is happening.', motif: 'fanfare', intensity: 1, tempo: 120, gains: g({ fanfare: 1, brass: 0.85, melody: 0.7, pulse: 0.55, harmony: 0.4, tension: 0.15 }), when: (i) => i.queenPromo, sample: { queenPromo: true } },
  { id: 'mate-in-one', title: 'Mate in one', blurb: 'The finish is sitting there. Brass holds a bright, shaky chord.', motif: 'fate', intensity: 0.92, tempo: 104, gains: g({ brass: 0.8, tension: 0.7, pulse: 0.6, melody: 0.45, fanfare: 0.35 }), when: (i) => i.mateInOne, sample: { mateInOne: true } },
  { id: 'lone-king', title: 'Lone king in danger', blurb: 'One king, and the other side still has an army. Low drums and a scary drone.', motif: 'mars', intensity: 0.95, tempo: 78, gains: g({ scare: 0.9, bass: 0.7, tension: 0.75, pulse: 0.55, melody: 0.15, harmony: 0.2, brass: 0.35 }), when: (i) => i.loneKingDanger, sample: { loneKingDanger: true } },
  { id: 'smothered', title: 'Smothered king', blurb: 'A knight check with nowhere to step. The air gets small and close.', motif: 'macabre', intensity: 0.8, tempo: 90, gains: g({ tension: 0.7, scare: 0.35, bass: 0.55, melody: 0.3, pulse: 0.4 }), when: (i) => i.smothered, sample: { smothered: true } },
  { id: 'double-check', title: 'Double check', blurb: 'Two attackers at once. The motif jumps and the pulse doubles.', motif: 'fate', intensity: 0.9, tempo: 126, gains: g({ tension: 0.85, brass: 0.7, pulse: 0.8, melody: 0.4 }), when: (i) => i.doubleCheck, sample: { doubleCheck: true, check: true } },
  { id: 'capture-storm', title: 'Capture storm', blurb: 'Captures in a row. The music builds like a chase scene and does not let go.', motif: 'mountain', intensity: 1, tempo: 132, gains: g({ brass: 0.9, tension: 0.85, pulse: 0.9, melody: 0.7, bass: 0.6 }), when: (i) => i.captureStreak >= 3 && i.quietPlies === 0, sample: { captureStreak: 4, quietPlies: 0 } },
  { id: 'sacrifice', title: 'Sacrifice', blurb: 'Material offered on purpose. A suspended chord, then a brighter answer.', motif: 'fate', intensity: 0.86, tempo: 100, gains: g({ tension: 0.8, brass: 0.55, melody: 0.5, harmony: 0.45 }), when: (i) => i.sacrifice, sample: { sacrifice: true } },
  { id: 'royal-fork', title: 'Royal fork', blurb: 'A knight eyes the king and the queen together. Mischief in the brass.', motif: 'comic', intensity: 0.75, tempo: 118, gains: g({ brass: 0.6, melody: 0.65, pulse: 0.5, tension: 0.45 }), when: (i) => i.royalFork, sample: { royalFork: true, fork: true } },
  { id: 'discovered-check', title: 'Discovered check', blurb: 'Someone stepped aside and the check was hiding. A sudden accent.', motif: 'fate', intensity: 0.84, tempo: 116, gains: g({ tension: 0.75, brass: 0.6, pulse: 0.55, melody: 0.4 }), when: (i) => i.discovered, sample: { discovered: true, check: true } },
  { id: 'check', title: 'Check', blurb: 'The king is touched. Strings lean in and the melody turns minor.', motif: 'fate', intensity: 0.7, tempo: 108, gains: g({ tension: 0.65, melody: 0.55, brass: 0.35, pulse: 0.4 }), when: (i) => i.check && !i.perpetual && !i.kingHunt, sample: { check: true } },
  { id: 'queen-trade', title: 'Queen trade', blurb: 'Both queens leave. The texture thins, like a ballroom after the waltz.', motif: 'promenade', intensity: 0.55, tempo: 84, gains: g({ melody: 0.4, harmony: 0.55, bass: 0.4, brass: 0.2, tension: 0.25 }), when: (i) => i.queenTrade, sample: { queenTrade: true, captureStreak: 1 } },
  { id: 'comeback', title: 'Comeback', blurb: 'Down a piece, then suddenly not. Hope climbs back into the tune.', motif: 'spring', intensity: 0.8, tempo: 112, gains: g({ melody: 0.75, brass: 0.45, harmony: 0.5, pulse: 0.4, fanfare: 0.2 }), when: (i) => i.comeback, sample: { comeback: true } },
  { id: 'blunder', title: 'Blunder', blurb: 'A piece left behind. The orchestra winces, comically, then carries on.', motif: 'comic', intensity: 0.6, tempo: 96, gains: g({ melody: 0.5, tension: 0.35, harmony: 0.3, elevator: 0.15 }), when: (i) => i.blunder, sample: { blunder: true } },
  { id: 'time-pressure', title: 'Time pressure', blurb: 'The clock is thin. A ticking pulse under a hurried classical line.', motif: 'mars', intensity: 0.78, tempo: 138, gains: g({ pulse: 0.85, tension: 0.6, bass: 0.5, melody: 0.35, scare: 0.2 }), when: (i) => i.timePressure, sample: { timePressure: true } },
  { id: 'king-hunt', title: 'King hunt', blurb: 'The king is chased across the board. Ostinato, no time to breathe.', motif: 'mars', intensity: 0.88, tempo: 128, gains: g({ pulse: 0.75, tension: 0.7, brass: 0.55, bass: 0.6, scare: 0.25 }), when: (i) => i.kingHunt && !i.perpetual, sample: { kingHunt: true } },
  { id: 'endgame-race', title: 'Endgame race', blurb: 'Passed pawns on both wings. Two melodies run toward the last rank.', motif: 'spring', intensity: 0.74, tempo: 120, gains: g({ melody: 0.7, pulse: 0.55, harmony: 0.4, brass: 0.3 }), when: (i) => i.endgameRace, sample: { endgameRace: true } },
  { id: 'near-stalemate', title: 'Near stalemate', blurb: 'Almost no legal moves, and not check. A nervous, tiny melody.', motif: 'comic', intensity: 0.45, tempo: 72, gains: g({ melody: 0.35, tension: 0.4, harmony: 0.25, pulse: 0.15 }), when: (i) => i.nearStalemate, sample: { nearStalemate: true } },
  { id: 'perpetual', title: 'Perpetual checks', blurb: 'Check, check, check. The phrase repeats until it becomes funny.', motif: 'macabre', intensity: 0.66, tempo: 110, gains: g({ melody: 0.5, pulse: 0.6, tension: 0.45, harmony: 0.3 }), when: (i) => i.perpetual, sample: { perpetual: true, check: true } },
  { id: 'back-rank', title: 'Back-rank threat', blurb: 'The king is home and the door is stuck. Low brass watches the last rank.', motif: 'macabre', intensity: 0.7, tempo: 92, gains: g({ bass: 0.65, tension: 0.55, brass: 0.4, scare: 0.2, melody: 0.25 }), when: (i) => i.backRank, sample: { backRank: true } },
  { id: 'fork', title: 'Fork', blurb: 'One piece, two targets. A playful accent, then a serious answer.', motif: 'spring', intensity: 0.68, tempo: 114, gains: g({ melody: 0.65, brass: 0.4, pulse: 0.45, tension: 0.35 }), when: (i) => i.fork, sample: { fork: true } },
  { id: 'pin', title: 'Pin', blurb: 'A piece cannot move without exposing the king. The harmony holds still.', motif: 'air', intensity: 0.58, tempo: 80, gains: g({ harmony: 0.7, tension: 0.4, melody: 0.35, bass: 0.4 }), when: (i) => i.pin, sample: { pin: true } },
  { id: 'skewer', title: 'Skewer', blurb: 'A valuable piece must step off a ray. The line slides downward.', motif: 'fate', intensity: 0.64, tempo: 98, gains: g({ melody: 0.55, tension: 0.5, brass: 0.3, bass: 0.4 }), when: (i) => i.skewer, sample: { skewer: true } },
  { id: 'en-passant', title: 'En passant', blurb: 'The sideways capture. A quick ornamental turn in the melody.', motif: 'spring', intensity: 0.6, tempo: 112, gains: g({ melody: 0.7, harmony: 0.4, pulse: 0.35, brass: 0.2 }), when: (i) => i.enPassant, sample: { enPassant: true, captureStreak: 1 } },
  { id: 'underpromotion', title: 'Underpromotion', blurb: 'Not a queen. The fanfare starts, notices, and laughs.', motif: 'comic', intensity: 0.72, tempo: 108, gains: g({ fanfare: 0.35, melody: 0.6, pulse: 0.4, harmony: 0.3 }), when: (i) => i.underPromo, sample: { underPromo: true } },
  { id: 'first-blood', title: 'First capture', blurb: 'The first piece falls. The bright opening darkens into something serious.', motif: 'fate', intensity: 0.62, tempo: 96, gains: g({ tension: 0.55, brass: 0.35, melody: 0.5, harmony: 0.4 }), when: (i) => i.firstBlood, sample: { firstBlood: true, captureStreak: 1, quietPlies: 0 } },
  { id: 'castle', title: 'Castle', blurb: 'The king tucks away and a rook wakes up. A processional, doors and drums.', motif: 'promenade', intensity: 0.5, tempo: 88, gains: g({ melody: 0.55, harmony: 0.6, bass: 0.45, brass: 0.25, pulse: 0.2 }), when: (i) => i.castle !== 'none', sample: { castle: 'K' } },
  { id: 'opposite-castle', title: 'Opposite castles', blurb: 'Kings on different wings. Two choirs, and a storm between them.', motif: 'macabre', intensity: 0.7, tempo: 102, gains: g({ harmony: 0.55, tension: 0.5, brass: 0.4, pulse: 0.35, melody: 0.4 }), when: (i) => i.oppositeCastle, sample: { oppositeCastle: true } },
  { id: 'hanging', title: 'Hanging piece', blurb: 'Something is loose. A questioning phrase, waiting for the grab.', motif: 'comic', intensity: 0.5, tempo: 92, gains: g({ melody: 0.5, tension: 0.35, harmony: 0.3, pulse: 0.2 }), when: (i) => i.hanging, sample: { hanging: true } },
  { id: 'passed-pawn', title: 'Passed pawn', blurb: 'A pawn with a clear road. The melody starts walking and will not stop.', motif: 'spring', intensity: 0.64, tempo: 108, gains: g({ melody: 0.7, pulse: 0.4, bass: 0.4, harmony: 0.45, fanfare: 0.1 }), when: (i) => i.passedPawn, sample: { passedPawn: true } },
  { id: 'gambit', title: 'Gambit', blurb: 'A pawn offered in the opening. Light, daring, a little smug.', motif: 'spring', intensity: 0.58, tempo: 112, gains: g({ melody: 0.65, harmony: 0.4, pulse: 0.3, brass: 0.2 }), when: (i) => i.gambit, sample: { gambit: true, openingBook: true } },
  { id: 'fifty-tension', title: 'Fifty-move tension', blurb: 'The move counter is getting old. The tune grows threadbare.', motif: 'aquarium', intensity: 0.4, tempo: 64, gains: g({ harmony: 0.5, melody: 0.3, tension: 0.25, bass: 0.3 }), when: (i) => i.fiftyTension, sample: { fiftyTension: true, quietPlies: 8 } },
  { id: 'repetition-looming', title: 'Repetition looming', blurb: 'This position has happened before. The motif winks and repeats a bar.', motif: 'air', intensity: 0.42, tempo: 76, gains: g({ melody: 0.45, harmony: 0.5, elevator: 0.15 }), when: (i) => i.repetitionTension, sample: { repetitionTension: true } },
  { id: 'king-dance', title: 'King dance', blurb: 'The kings shuffle back and forth. Peekaboo, in very polite chords.', motif: 'elevator', intensity: 0.22, tempo: 68, gains: g({ elevator: 0.85, melody: 0.2, harmony: 0.25, bass: 0.2, pulse: 0.05, tension: 0 }), when: (i) => i.kingDance, sample: { kingDance: true, shuffling: true, quietPlies: 6 } },
  { id: 'shuffle', title: 'Shuffle', blurb: 'Pieces step forth and back. Elevator classical: pleasant, and a bit bored.', motif: 'elevator', intensity: 0.18, tempo: 66, gains: g({ elevator: 0.9, harmony: 0.3, melody: 0.15, bass: 0.2, tension: 0, pulse: 0.05 }), when: (i) => i.shuffling, sample: { shuffling: true, quietPlies: 8 } },
  { id: 'long-quiet', title: 'Long quiet', blurb: 'No captures for a long stretch. The score drifts into muzak with a wig.', motif: 'elevator', intensity: 0.2, tempo: 64, gains: g({ elevator: 0.8, harmony: 0.35, melody: 0.2, bass: 0.22, tension: 0 }), when: (i) => i.longQuiet, sample: { longQuiet: true, quietPlies: 12 } },
  { id: 'capture', title: 'Capture', blurb: 'A piece is taken. The tone turns serious, and it will fade if the fight calms down.', motif: 'fate', intensity: 0.66, tempo: 100, gains: g({ tension: 0.6, brass: 0.4, melody: 0.5, pulse: 0.35, harmony: 0.4 }), when: (i) => i.captureStreak >= 1 && i.quietPlies === 0, sample: { captureStreak: 1, quietPlies: 0 } },
  { id: 'capture-aftermath', title: 'After the capture', blurb: 'The serious color is still in the room, but it is leaving if nobody else falls.', motif: 'fate', intensity: 0.4, tempo: 88, gains: g({ tension: 0.28, brass: 0.18, melody: 0.45, harmony: 0.5 }), when: (i) => i.captureStreak >= 1 && i.quietPlies > 0 && i.quietPlies < 5, sample: { captureStreak: 2, quietPlies: 2 } },
  { id: 'queens-tension', title: 'Queens on the board', blurb: 'Both queens are still out, watching each other. Elegant and sharp.', motif: 'macabre', intensity: 0.52, tempo: 92, gains: g({ melody: 0.55, harmony: 0.5, tension: 0.3, brass: 0.2 }), when: (i) => i.queensTension, sample: { queensTension: true } },
  { id: 'rook-endgame', title: 'Rook endgame', blurb: 'Rooks and pawns. Open files, long notes, a practical kind of drama.', motif: 'promenade', intensity: 0.48, tempo: 86, gains: g({ bass: 0.5, melody: 0.45, harmony: 0.4, pulse: 0.25 }), when: (i) => i.rookEndgame, sample: { rookEndgame: true } },
  { id: 'minor-endgame', title: 'Minor-piece endgame', blurb: 'Knights and bishops left to talk. Light, precise, a little sly.', motif: 'aquarium', intensity: 0.4, tempo: 80, gains: g({ melody: 0.55, harmony: 0.5, bass: 0.3, pulse: 0.1 }), when: (i) => i.minorEndgame, sample: { minorEndgame: true } },
  { id: 'bishop-pair', title: 'Bishop pair', blurb: 'Two bishops against one. The harmony opens into wider intervals.', motif: 'air', intensity: 0.46, tempo: 90, gains: g({ harmony: 0.65, melody: 0.5, bass: 0.35 }), when: (i) => i.bishopPair, sample: { bishopPair: true } },
  { id: 'outpost', title: 'Knight outpost', blurb: 'A knight sits where no pawn can bother it. A smug little fanfare.', motif: 'comic', intensity: 0.44, tempo: 100, gains: g({ melody: 0.55, brass: 0.25, pulse: 0.3, harmony: 0.35 }), when: (i) => i.outpost, sample: { outpost: true } },
  { id: 'opening-book', title: 'Opening theory', blurb: 'A known first chapter. Bright, confident, still introducing the themes.', motif: 'spring', intensity: 0.42, tempo: 104, gains: g({ melody: 0.6, harmony: 0.5, bass: 0.35, pulse: 0.2 }), when: (i) => i.openingBook, sample: { openingBook: true } },
  { id: 'development', title: 'Development', blurb: 'Pieces leave home. The orchestra fills in, one desk at a time.', motif: 'air', intensity: 0.38, tempo: 96, gains: g({ melody: 0.55, harmony: 0.55, bass: 0.35, pulse: 0.15 }), when: (i) => i.development, sample: { development: true } },
  { id: 'center', title: 'Center claim', blurb: 'A pawn takes the middle. Simple, sunny, ready for trouble.', motif: 'spring', intensity: 0.36, tempo: 100, gains: g({ melody: 0.55, harmony: 0.5, bass: 0.35 }), when: (i) => i.center, sample: { center: true } },
  { id: 'calm', title: 'Calm classical', blurb: 'Nothing loud is happening. A public-domain air, patiently.', motif: 'air', intensity: 0.3, tempo: 84, gains: g({ melody: 0.5, harmony: 0.55, bass: 0.4, tension: 0.04, pulse: 0.1 }), when: () => true, sample: {} },
];

function captureEnergy(input: MusicInput): number {
  if (input.captureStreak <= 0) return 0;
  const peak = Math.min(1, 0.45 + input.captureStreak * 0.14);
  if (input.quietPlies <= 0) return peak;
  if (input.quietPlies >= 5) return 0;
  return peak * (1 - input.quietPlies / 5);
}

export function selectMusic(input: MusicInput): MusicMix {
  const rule = MUSIC_RULES.find((r) => r.when(input)) ?? MUSIC_RULES[MUSIC_RULES.length - 1]!;
  const energy = captureEnergy(input);
  const gains = { ...rule.gains };
  if (rule.id !== 'queen-promo' && rule.id !== 'checkmate') {
    gains.tension = Math.min(1, gains.tension + energy * 0.55);
    gains.brass = Math.min(1, gains.brass + energy * 0.4);
    gains.pulse = Math.min(1, gains.pulse + energy * 0.25);
  }
  let motif = rule.motif;
  let tempo = rule.tempo;
  let intensity = rule.intensity;
  if (input.captureStreak >= 3 && input.quietPlies === 0 && rule.id !== 'queen-promo' && rule.id !== 'checkmate' && rule.id !== 'lone-king') {
    motif = 'mountain';
    tempo = 120 + Math.min(4, input.captureStreak) * 6;
    intensity = Math.max(intensity, 0.9);
  } else if (energy > 0 && energy < 0.35 && (motif === 'air' || motif === 'spring' || motif === 'aquarium')) {
    intensity = Math.max(intensity, 0.35 + energy);
  }
  if (input.shuffling && input.quietPlies >= 6 && rule.id !== 'king-dance' && !input.check && input.phase === 'play') {
    motif = 'elevator';
    gains.elevator = Math.max(gains.elevator, 0.75);
    gains.tension *= 0.3;
  }
  return {
    id: rule.id,
    title: rule.title,
    blurb: rule.blurb,
    motif,
    intensity,
    tempo,
    gains,
  };
}

export const MUSIC_STATES = MUSIC_RULES.map((r) => ({
  id: r.id,
  title: r.title,
  blurb: r.blurb,
  motif: r.motif,
}));
