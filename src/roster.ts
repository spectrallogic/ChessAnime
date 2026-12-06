export type Faction = 'dawn' | 'night';
export type FightKind = 'rush' | 'arc' | 'leap' | 'gag';
export type Hair = 'bob' | 'long' | 'spiky' | 'bun' | 'wave' | 'hood' | 'short' | 'twin';
export type Body = 'small' | 'tall' | 'broad';
export type Eyes = 'round' | 'sharp' | 'soft';
export type Weapon =
  | 'spear' | 'crescents' | 'bow' | 'hammer' | 'ribbon' | 'sunblade'
  | 'kunai' | 'rapier' | 'staff' | 'axe' | 'whip' | 'cane';
export type Prop =
  | 'lantern' | 'fox' | 'ofuda' | 'shield' | 'bell' | 'scarf'
  | 'bat' | 'moon' | 'monocle' | 'rose' | 'candles' | 'charm';

export interface FightStyle {
  id: string;
  name: string;
  kind: FightKind;
  shout: string;
  ko: string;
}

export interface Palette {
  skin: string;
  skinShade: string;
  hair: string;
  hairShine: string;
  cloth: string;
  clothShade: string;
  clothDeep: string;
  trim: string;
  metal: string;
  metalShade: string;
  accent: string;
  cape: string;
  capeShade: string;
}

export interface Character {
  piece: string;
  name: string;
  title: string;
  faction: Faction;
  weapon: Weapon;
  hair: Hair;
  body: Body;
  eyes: Eyes;
  prop: Prop;
  extra: 'none' | 'fang' | 'freckles' | 'blush' | 'mask';
  styles: FightStyle[];
  colors: Palette;
}

const dawnRim = '#ffe7b0';
const nightRim = '#c6ecff';

function styles(rows: [string, string, FightKind, string, string][]): FightStyle[] {
  return rows.map(([id, name, kind, shout, ko]) => ({ id, name, kind, shout, ko }));
}

export const ROSTER: Character[] = [
  {
    piece: 'P', name: 'Aiko', title: 'Lantern Page', faction: 'dawn', weapon: 'spear', hair: 'bob', body: 'small', eyes: 'round', prop: 'lantern', extra: 'freckles',
    colors: { skin: '#f6d2b4', skinShade: '#e0a784', hair: '#ff8fb3', hairShine: '#ffe0ea', cloth: '#fff6e4', clothShade: '#f0d2a4', clothDeep: '#c98462', trim: '#7ec8ff', metal: '#ffe7a3', metalShade: '#c8963a', accent: '#ffb45a', cape: '#8eb8ff', capeShade: '#4d74c4' },
    styles: styles([
      ['aiko-poke', 'Lantern Poke', 'rush', 'Excuse me!', 'Star nap.'],
      ['aiko-sweep', 'Spear Sweep', 'arc', 'Wide one!', 'Down, gently.'],
      ['aiko-hop', 'Hop Kick', 'leap', 'Coming through!', 'Nice landing. Theirs.'],
      ['aiko-rice', 'Rice Ball Bonk', 'gag', 'Snack attack!', 'Best loss, with lunch.'],
    ]),
  },
  {
    piece: 'N', name: 'Ren', title: 'Fox Cavalier', faction: 'dawn', weapon: 'crescents', hair: 'spiky', body: 'tall', eyes: 'sharp', prop: 'fox', extra: 'none',
    colors: { skin: '#f3c8a8', skinShade: '#d49274', hair: '#9ad7ff', hairShine: '#f4fbff', cloth: '#f7fbff', clothShade: '#c5ddf5', clothDeep: '#3e6ea8', trim: '#ffe08a', metal: '#f4f7ff', metalShade: '#8aa4c8', accent: '#ffb15a', cape: '#d8f4ff', capeShade: '#6eb0e0' },
    styles: styles([
      ['ren-dash', 'Fox Dash', 'rush', 'Go!', 'The fox approved.'],
      ['ren-crescent', 'Crescent Arc', 'arc', 'Moon cut!', 'Sit down, shining.'],
      ['ren-leap', 'Kami Leap', 'leap', 'Air time!', 'Gravity wins.'],
      ['ren-trip', 'Heroic Trip', 'gag', 'On purpose!', 'Ten out of ten fall.'],
    ]),
  },
  {
    piece: 'B', name: 'Hana', title: 'Shrine Archer', faction: 'dawn', weapon: 'bow', hair: 'long', body: 'tall', eyes: 'soft', prop: 'ofuda', extra: 'blush',
    colors: { skin: '#f8d5bc', skinShade: '#e2a88a', hair: '#ffd0e0', hairShine: '#fff7fb', cloth: '#fffaf4', clothShade: '#f3c7c2', clothDeep: '#c4546a', trim: '#f2c14e', metal: '#fff1c9', metalShade: '#d0a04a', accent: '#ff7d92', cape: '#ffe1ea', capeShade: '#e08aa4' },
    styles: styles([
      ['hana-volley', 'Ofuda Volley', 'rush', 'Notes away!', 'Signed and starred.'],
      ['hana-arc', 'Sacred Arc', 'arc', 'Draw.', 'Released.'],
      ['hana-leap', 'Petal Leap', 'leap', 'From the eaves!', 'Soft landing, hard tap.'],
      ['hana-charm', 'Charm to the Face', 'gag', 'Bless you!', 'The paper wins.'],
    ]),
  },
  {
    piece: 'R', name: 'Tetsu', title: 'Gate Captain', faction: 'dawn', weapon: 'hammer', hair: 'short', body: 'broad', eyes: 'soft', prop: 'shield', extra: 'blush',
    colors: { skin: '#e8b894', skinShade: '#c48462', hair: '#6a4030', hairShine: '#d8a07a', cloth: '#f4efe4', clothShade: '#c8b49a', clothDeep: '#6d5344', trim: '#f0c35a', metal: '#f7f2ea', metalShade: '#8d97a8', accent: '#ffb703', cape: '#d7e4f5', capeShade: '#6e86a8' },
    styles: styles([
      ['tetsu-guard', 'Gate Rush', 'rush', 'Hold!', 'Gate closed.'],
      ['tetsu-hammer', 'Sun Hammer', 'arc', 'Wide swing!', 'Sit, friend.'],
      ['tetsu-quake', 'Kind Quake', 'leap', 'Coming down!', 'The floor said nope.'],
      ['tetsu-mug', 'Mug Bonk', 'gag', 'Wrong mug!', 'Hammer mug wins.'],
    ]),
  },
  {
    piece: 'Q', name: 'Seraphine', title: 'Ribbon Saint', faction: 'dawn', weapon: 'ribbon', hair: 'wave', body: 'tall', eyes: 'soft', prop: 'bell', extra: 'blush',
    colors: { skin: '#fbe0cc', skinShade: '#e4b190', hair: '#fff1c9', hairShine: '#ffffff', cloth: '#fffaf2', clothShade: '#f6d9a8', clothDeep: '#e09a3e', trim: '#9fd0ff', metal: '#fff6d4', metalShade: '#e0b45a', accent: '#ffd1e8', cape: '#f7e7ff', capeShade: '#c9a6e8' },
    styles: styles([
      ['sera-rush', 'Ribbon Rush', 'rush', 'Three beats.', 'And rest.'],
      ['sera-arc', 'Saint Arc', 'arc', 'Sing.', 'The note lands.'],
      ['sera-leap', 'Bell Leap', 'leap', 'From the choir!', 'Encore, seated.'],
      ['sera-ribbon', 'Ribbon Wrap', 'gag', 'Hold still.', 'Wrapped, not hurt. Stars.'],
    ]),
  },
  {
    piece: 'K', name: 'Sora', title: 'Dawn Sovereign', faction: 'dawn', weapon: 'sunblade', hair: 'short', body: 'tall', eyes: 'soft', prop: 'bell', extra: 'freckles',
    colors: { skin: '#f7d3b6', skinShade: '#e0a784', hair: '#ffe08a', hairShine: '#fff8df', cloth: '#fff8ec', clothShade: '#f3d7a2', clothDeep: '#d08a3c', trim: '#7fb2ff', metal: '#fff3c4', metalShade: '#e6b84e', accent: '#ffd56a', cape: '#ffd9a8', capeShade: '#e09050' },
    styles: styles([
      ['sora-step', 'Sun Steps', 'rush', 'With me.', 'Well played.'],
      ['sora-arc', 'Dawn Arc', 'arc', 'Clean.', 'Bow, then stars.'],
      ['sora-leap', 'Quiet Leap', 'leap', 'Still royal.', 'Even in the air.'],
      ['sora-peek', 'Peekaboo Tap', 'gag', 'Peek.', 'Boo. You may sit.'],
    ]),
  },
  {
    piece: 'p', name: 'Kage', title: 'Ink Spark', faction: 'night', weapon: 'kunai', hair: 'spiky', body: 'small', eyes: 'sharp', prop: 'scarf', extra: 'blush',
    colors: { skin: '#f0cbb8', skinShade: '#c98978', hair: '#2a1840', hairShine: '#ff5d7a', cloth: '#2a2038', clothShade: '#4a3058', clothDeep: '#140c18', trim: '#e23b5a', metal: '#d5d0ea', metalShade: '#6e789c', accent: '#ff6b8a', cape: '#3a2158', capeShade: '#1a1024' },
    styles: styles([
      ['kage-poke', 'Ink Jabs', 'rush', 'Tag!', 'You are it. And out.'],
      ['kage-arc', 'Scarf Arc', 'arc', 'Wide!', 'Scarf says goodnight.'],
      ['kage-leap', 'Spark Leap', 'leap', 'From the ink!', 'Splat, but make it stars.'],
      ['kage-doodle', 'Doodle Bonk', 'gag', 'I drew this!', 'The drawing won.'],
    ]),
  },
  {
    piece: 'n', name: 'Vesper', title: 'Dusk Duelist', faction: 'night', weapon: 'rapier', hair: 'wave', body: 'tall', eyes: 'sharp', prop: 'bat', extra: 'mask',
    colors: { skin: '#f2d0c0', skinShade: '#c98b86', hair: '#6b4cff', hairShine: '#e6e0ff', cloth: '#241433', clothShade: '#3c2458', clothDeep: '#120816', trim: '#c9a36a', metal: '#e7e9ff', metalShade: '#8d93b8', accent: '#ff5f8a', cape: '#2a1848', capeShade: '#140818' },
    styles: styles([
      ['vesper-flick', 'Rapier Flicks', 'rush', 'One, two.', 'Touch. Stars.'],
      ['vesper-arc', 'Dusk Lunge', 'arc', 'En garde.', 'A polite ending.'],
      ['vesper-leap', 'Bat Leap', 'leap', 'Coat, fly!', 'The coat landed better.'],
      ['vesper-cape', 'Cape Betrayal', 'gag', 'Dramatic turn!', 'Laundry: 1. Me: seated.'],
    ]),
  },
  {
    piece: 'b', name: 'Nyx', title: 'Star Oracle', faction: 'night', weapon: 'staff', hair: 'hood', body: 'tall', eyes: 'soft', prop: 'moon', extra: 'none',
    colors: { skin: '#e7c8be', skinShade: '#b88888', hair: '#d7d4ff', hairShine: '#ffffff', cloth: '#1b1430', clothShade: '#32245a', clothDeep: '#100a1c', trim: '#9ae7ff', metal: '#e4f7ff', metalShade: '#6f8ea8', accent: '#c9b6ff', cape: '#241848', capeShade: '#120c24' },
    styles: styles([
      ['nyx-tap', 'Star Taps', 'rush', 'Three wishes.', 'Wish granted. Sit.'],
      ['nyx-arc', 'Moon Arc', 'arc', 'The chart says...', 'The chart was right.'],
      ['nyx-leap', 'Orbit Leap', 'leap', 'Leaving orbit!', 'Reentry, cartoon.'],
      ['nyx-hat', 'Hat Feint', 'gag', 'Look at the hat!', 'The hat was the attack.'],
    ]),
  },
  {
    piece: 'r', name: 'Grimm', title: 'Mantle Baron', faction: 'night', weapon: 'axe', hair: 'short', body: 'broad', eyes: 'soft', prop: 'monocle', extra: 'blush',
    colors: { skin: '#e8c0b0', skinShade: '#c48478', hair: '#3a2848', hairShine: '#a890c0', cloth: '#2a1830', clothShade: '#4a2848', clothDeep: '#140810', trim: '#e6c27a', metal: '#ded8ea', metalShade: '#7d738f', accent: '#ff8aa0', cape: '#3a1830', capeShade: '#1a0c14' },
    styles: styles([
      ['grimm-rush', 'Mantle Rush', 'rush', 'Coming through!', 'The coat arrives first.'],
      ['grimm-arc', 'Polished Axe', 'arc', 'Mind the shine!', 'Seated, sir or madam.'],
      ['grimm-leap', 'Baron Leap', 'leap', 'For the house!', 'The house felt that.'],
      ['grimm-fog', 'Foggy Monocle', 'gag', 'I can hear you!', 'Left. The floor is left.'],
    ]),
  },
  {
    piece: 'q', name: 'Noir', title: 'Waltz Duchess', faction: 'night', weapon: 'whip', hair: 'bob', body: 'tall', eyes: 'sharp', prop: 'rose', extra: 'blush',
    colors: { skin: '#f6d2c4', skinShade: '#d29288', hair: '#1a1020', hairShine: '#ff7090', cloth: '#2a1020', clothShade: '#5a2040', clothDeep: '#140810', trim: '#f0c36a', metal: '#f4e6c4', metalShade: '#a88448', accent: '#ff4d6d', cape: '#4a1830', capeShade: '#200810' },
    styles: styles([
      ['noir-steps', 'Waltz Steps', 'rush', 'And one.', 'And sit.'],
      ['noir-arc', 'Whip Arc', 'arc', 'Hem up.', 'The rose remains.'],
      ['noir-leap', 'Ballroom Leap', 'leap', 'May I?', 'You may sit.'],
      ['noir-fan', 'Formal Fan', 'gag', 'Complaint!', 'Filed. With stars.'],
    ]),
  },
  {
    piece: 'k', name: 'Lumen', title: 'Candle Count', faction: 'night', weapon: 'cane', hair: 'wave', body: 'tall', eyes: 'soft', prop: 'candles', extra: 'fang',
    colors: { skin: '#f3d0c4', skinShade: '#c98e88', hair: '#e7e2f4', hairShine: '#ffffff', cloth: '#221428', clothShade: '#3a2444', clothDeep: '#100810', trim: '#f0d7a0', metal: '#f7f1d8', metalShade: '#b9a06a', accent: '#ffb45a', cape: '#3a2048', capeShade: '#180c20' },
    styles: styles([
      ['lumen-tap', 'Cane Taps', 'rush', 'If I may.', 'You may rest.'],
      ['lumen-arc', 'Candle Arc', 'arc', 'Mind the wax.', 'A bright ending.'],
      ['lumen-leap', 'Count Leap', 'leap', 'Unexpected!', 'Still elegant. Mostly.'],
      ['lumen-boo', 'Peekaboo', 'gag', 'Boo.', 'Cookie? And stars.'],
    ]),
  },
];

export const RIM: Record<Faction, string> = { dawn: dawnRim, night: nightRim };
export const OUTLINE: Record<Faction, string> = { dawn: '#2a1608', night: '#140810' };

const byPiece = new Map(ROSTER.map((c) => [c.piece, c]));

export function characterByPiece(piece: string): Character {
  return byPiece.get(piece) ?? ROSTER[0]!;
}

export function factionOfPiece(piece: string): Faction {
  return piece === piece.toUpperCase() ? 'dawn' : 'night';
}

export type ArenaId = 'shrine' | 'nave' | 'dojo' | 'abyss' | 'bamboo';

export const ARENAS: { id: ArenaId; name: string; blurb: string }[] = [
  { id: 'shrine', name: 'Moonlit Shrine', blurb: 'Torii, lanterns, and a moon that referees.' },
  { id: 'nave', name: 'Crimson Nave', blurb: 'Candles, a rose window, and very polite bats.' },
  { id: 'dojo', name: 'Sakura Dojo', blurb: 'Wood, scrolls, petals, and a koi with opinions.' },
  { id: 'abyss', name: 'Starlit Abyss', blurb: 'Floating stone, aurora, and too many constellations.' },
  { id: 'bamboo', name: 'Bamboo Rain', blurb: 'Green rain, fireflies, and a quiet roof.' },
];
