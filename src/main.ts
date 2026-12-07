import './style.css';
import { LEVELS, levelById, type LevelId } from './ai';
import { drawArena } from './arenas';
import { cloneGame, colorOf, findLegal, inCheck, legalMoves, loadFen, makeMove, moveUci, newGame, parseSq, playUcis, sqName, status, toSan, unmakeMove, type Game, type Move, type Status } from './chess';
import { type Frequency } from './cutscenes';
import { demoBrief, drawDuel, galleryBrief, galleryCatalog, shouldPlayDuel, startDuel, type DuelPlay, type MoveFacts } from './duel';
import { loadFighters, whenFightersReady } from './fighters';
import { loadArtPack, whenArtReady } from './artpack';
import { selectMusic, blankInput } from './music';
import { ChessLink } from './net';
import { freshNet, reduceNet, rolePlays, type NetMessage, type NetState, type Role } from './protocol';
import { drawWorld, layoutBoard, squareAt, type BoardGeom } from './render';
import { isCompleteRoom, makeRoomId, normalizeRoom, prettyCode, roomUrl } from './roomcode';
import { ARENAS, characterByPiece, type ArenaId } from './roster';
import { mulberry32 } from './rng';
import { loadGallery, loadSettings, saveGallery, saveSettings, type Settings } from './settings';
import { analyze, type Reading } from './tactics';
import { Score } from './audio';

type Screen = 'title' | 'help' | 'settings' | 'gallery' | 'cpu' | 'local' | 'online' | 'play';
type Mode = 'cpu' | 'local' | 'online';

interface Anim {
  from: number;
  to: number;
  t: number;
  defender: string | null;
  move: Move;
  san: string;
}

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
const ui = document.querySelector<HTMLDivElement>('#ui')!;
const ctx = canvas.getContext('2d')!;
const score = new Score();

const settings = loadSettings();
let found = loadGallery();
let screen: Screen = 'title';
let uiStamp = '';
let geom: BoardGeom = { x: 0, y: 0, cell: 48 };
let link: ChessLink | null = null;

const app = {
  mode: 'cpu' as Mode,
  game: newGame(),
  human: 'w' as 'w' | 'b',
  level: settings.level,
  timed: false,
  flipLocal: settings.flip,
  clock: { w: 600_000, b: 600_000 },
  log: [] as string[],
  selected: null as number | null,
  legal: [] as Move[],
  anim: null as Anim | null,
  duel: null as DuelPlay | null,
  promote: null as Move[] | null,
  result: '',
  banner: 'Calm classical',
  note: '',
  reading: null as Reading | null,
  lastCut: 0,
  recent: [] as string[],
  thinking: 0,
  shake: 0,
  lastFrom: null as number | null,
  lastTo: null as number | null,
  net: null as NetState | null,
  role: null as Role | null,
  room: '',
  rng: mulberry32((Math.random() * 1e9) | 0),
  last: performance.now(),
};

let thinkToken = 0;
let worker: Worker | null = null;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function markUi(): void {
  uiStamp = '';
}

function clockSnap() {
  return { enabled: app.timed, w: app.clock.w, b: app.clock.b };
}

function boardFlip(): boolean {
  if (app.mode === 'local') return app.flipLocal && app.game.turn === 'b';
  if (app.mode === 'cpu') return app.human === 'b';
  if (app.mode === 'online' && app.role && app.net) return rolePlays(app.net, app.role) === 'b';
  return false;
}

function myTurn(): boolean {
  if (app.result || app.duel || app.promote || app.anim) return false;
  const st = status(app.game);
  if (st.kind !== 'play' && st.kind !== 'check') return false;
  if (app.mode === 'local') return true;
  if (app.mode === 'cpu') return app.game.turn === app.human && app.thinking === 0;
  if (app.mode === 'online' && app.role && app.net) return rolePlays(app.net, app.role) === app.game.turn;
  return false;
}

function resultText(st: Status): string {
  if (st.kind === 'checkmate') return st.winner === 'w' ? 'Checkmate. The Choir of the First Lantern wins.' : 'Checkmate. House Velvet Eclipse wins.';
  if (st.kind === 'stalemate') return 'Stalemate. A draw, and somebody finds the cookies.';
  if (st.kind === 'repetition') return 'Threefold repetition. The same scene, three times. Draw.';
  if (st.kind === 'fifty') return 'Fifty moves with no capture or pawn. Draw.';
  if (st.kind === 'insufficient') return 'Not enough material left to finish the story. Draw.';
  return '';
}

function applyMusicFromStatus(): void {
  const st = status(app.game);
  const input = blankInput();
  if (st.kind === 'check') input.check = true;
  if (st.kind === 'checkmate' || st.kind === 'stalemate' || st.kind === 'fifty' || st.kind === 'repetition' || st.kind === 'insufficient') {
    input.phase = st.kind;
  }
  const mix = selectMusic(input);
  app.banner = `${mix.title} — ${mix.blurb}`;
  score.setMix(mix);
}

function freshGame(): void {
  app.game = newGame();
  app.log = [];
  app.selected = null;
  app.legal = [];
  app.anim = null;
  app.duel = null;
  app.promote = null;
  app.result = '';
  app.lastCut = 0;
  app.recent = [];
  app.thinking = 0;
  thinkToken++;
  app.shake = 0;
  app.lastFrom = null;
  app.lastTo = null;
  app.clock = { w: 10 * 60_000, b: 10 * 60_000 };
  app.reading = null;
  applyMusicFromStatus();
}

function setScreen(next: Screen): void {
  screen = next;
  markUi();
}

function remember(id: string): void {
  if (found.includes(id)) return;
  found = found.concat(id);
  saveGallery(found);
}

function commit(move: Move, broadcast: boolean): void {
  const before = cloneGame(app.game);
  const san = toSan(app.game, move);
  const defender = move.enPassant ? (before.turn === 'w' ? 'p' : 'P') : before.board[move.to];
  const captured = Boolean(defender);
  makeMove(app.game, move);
  app.log.push(san);
  app.selected = null;
  app.legal = [];
  app.promote = null;
  app.lastFrom = move.from;
  app.lastTo = move.to;
  app.anim = { from: move.from, to: move.to, t: 0, defender, move, san };
  const reading = analyze(before, app.game, move, clockSnap());
  app.reading = reading;
  const mix = selectMusic(reading.music);
  app.banner = `${mix.title} — ${mix.blurb}`;
  score.setMix(mix);
  if (move.promotion) score.sfx('promote');
  else if (move.castle) score.sfx('castle');
  else if (captured) score.sfx('capture');
  else score.sfx('move');
  if (inCheck(app.game) || status(app.game).kind === 'checkmate') score.sfx('check');
  if (!settings.reduce && captured) app.shake = 4;
  if (broadcast && app.mode === 'online' && app.role && app.net && link) {
    const msg: NetMessage = { t: 'move', uci: moveUci(move), ply: app.game.ucis.length - 1 };
    const res = reduceNet(app.net, msg, app.role);
    if (!res.error) app.net = res.state;
    link.send(msg);
    if (app.role === 'host') link.send({ t: 'state', ucis: app.net.ucis.slice() });
  }
  markUi();
}

function onAnimDone(): void {
  const anim = app.anim;
  app.anim = null;
  if (!anim) return;
  if (maybeDuel(anim)) return;
  afterHit();
}

function afterHit(): void {
  const st = status(app.game);
  if (st.kind !== 'play' && st.kind !== 'check') {
    app.result = resultText(st);
    const mix = selectMusic({ ...blankInput(), phase: st.kind === 'checkmate' ? 'checkmate' : st.kind });
    app.banner = `${mix.title} — ${mix.blurb}`;
    score.setMix(mix);
    markUi();
    return;
  }
  if (app.mode === 'cpu' && app.game.turn !== app.human) askCpu();
}

function maybeDuel(anim: Anim): boolean {
  const arrived = app.game.board[anim.to];
  const moverSide = app.game.turn === 'w' ? 'b' : 'w';
  const st = status(app.game);
  const mate = st.kind === 'checkmate';
  const check = mate || st.kind === 'check' || inCheck(app.game);
  const promo = Boolean(anim.move.promotion);
  const mover = promo ? (moverSide === 'w' ? 'P' : 'p') : (arrived ?? (moverSide === 'w' ? 'K' : 'k'));
  const facts: MoveFacts = {
    san: anim.san,
    fromSq: sqName(anim.from),
    toSq: sqName(anim.to),
    mover,
    defender: anim.defender,
    become: promo && arrived ? arrived : null,
    enPassant: Boolean(anim.move.enPassant),
    castle: anim.move.castle ?? null,
    check,
    mate,
  };
  const brief = shouldPlayDuel({
    frequency: settings.frequency,
    ply: app.game.ucis.length,
    lastPly: app.lastCut,
    rng: app.rng,
    facts,
  });
  if (!brief) return false;
  app.duel = startDuel(brief, performance.now());
  app.lastCut = app.game.ucis.length;
  remember(brief.id);
  markUi();
  return true;
}

function askCpu(): void {
  const level = levelById(app.level);
  thinkToken++;
  const id = thinkToken;
  app.thinking = id;
  worker ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (ev: MessageEvent<{ id: number; uci: string }>) => {
    if (ev.data.id !== thinkToken) return;
    app.thinking = 0;
    const move = findLegal(app.game, ev.data.uci);
    if (move && app.mode === 'cpu' && !app.result) commit(move, false);
    markUi();
  };
  worker.postMessage({
    id,
    ucis: app.game.ucis.slice(),
    depth: level.depth,
    ms: level.ms,
    randomness: level.randomness,
    blunder: level.blunder,
    seed: (app.rng() * 1e9) | 0,
  });
  markUi();
}

function undo(): void {
  if (app.mode === 'online' || app.duel || app.anim) return;
  thinkToken++;
  app.thinking = 0;
  const steps = app.mode === 'cpu' && app.game.turn !== app.human ? 1 : app.mode === 'cpu' ? 2 : 1;
  for (let i = 0; i < steps && app.game.history.length; i++) {
    unmakeMove(app.game);
    app.log.pop();
  }
  if (app.mode === 'cpu' && app.game.turn !== app.human && app.game.history.length) {
    unmakeMove(app.game);
    app.log.pop();
  }
  app.selected = null;
  app.legal = [];
  app.result = '';
  app.promote = null;
  applyMusicFromStatus();
  markUi();
}

function startCpu(): void {
  app.mode = 'cpu';
  app.human = settings.human;
  app.level = settings.level;
  app.timed = settings.timed;
  app.flipLocal = false;
  freshGame();
  setScreen('play');
  if (app.human === 'b') askCpu();
}

function startLocal(): void {
  app.mode = 'local';
  app.timed = settings.timed;
  app.flipLocal = settings.flip;
  freshGame();
  setScreen('play');
}

async function createRoom(): Promise<void> {
  await score.unlock();
  link?.destroy();
  link = new ChessLink();
  app.role = 'host';
  app.room = makeRoomId();
  app.net = freshNet();
  app.net.names.host = 'Dawn';
  app.note = 'Opening the room…';
  link.onMessage = (msg) => onNet(msg);
  setScreen('online');
  try {
    await link.host(app.room);
    app.note = `Room ${prettyCode(app.room)} is open.`;
  } catch (err) {
    app.note = err instanceof Error ? err.message : 'Could not open the room.';
  }
  markUi();
}

async function joinRoom(raw: string): Promise<void> {
  const id = normalizeRoom(raw);
  if (!isCompleteRoom(id)) {
    app.note = 'Enter the five-character code.';
    markUi();
    return;
  }
  await score.unlock();
  link?.destroy();
  link = new ChessLink();
  app.role = 'guest';
  app.room = id;
  app.net = freshNet();
  app.note = 'Connecting…';
  link.onMessage = (msg) => onNet(msg);
  setScreen('online');
  try {
    await link.join(id);
    link.send({ t: 'hello', name: 'Eclipse' });
    app.note = `Joined ${prettyCode(id)}. Waiting for the host to start.`;
  } catch (err) {
    app.note = err instanceof Error ? err.message : 'Could not join.';
  }
  markUi();
}

function onNet(msg: NetMessage): void {
  if (!app.net || !app.role) return;
  const sender: Role = app.role === 'host' ? 'guest' : 'host';
  const before = app.net.ucis.length;
  const res = reduceNet(app.net, msg, sender);
  app.net = res.state;
  if (msg.t === 'hello' && app.role === 'host') {
    const start: NetMessage = {
      t: 'start',
      hostWhite: settings.human === 'w',
      arena: settings.arena,
      timed: settings.timed,
      baseMs: 600_000,
      name: 'Dawn',
    };
    const begun = reduceNet(app.net, start, 'host');
    app.net = begun.state;
    link?.send(start);
    enterOnline();
    return;
  }
  if (msg.t === 'start' && app.role === 'guest') {
    settings.arena = (app.net.arena as ArenaId) || settings.arena;
    enterOnline();
    return;
  }
  if (screen !== 'play') return;
  if (app.net.ucis.length > before || msg.t === 'state') adoptNet();
  if (app.net.result === 'resign-host') app.result = 'Dawn resigned.';
  if (app.net.result === 'resign-guest') app.result = 'Eclipse resigned.';
  if (app.net.result === 'draw') app.result = 'Draw agreed.';
  if (app.role === 'host' && (msg.t === 'move' || msg.t === 'resign' || msg.t === 'draw')) {
    link?.send({ t: 'state', ucis: app.net.ucis.slice() });
  }
  markUi();
}

function enterOnline(): void {
  if (!app.net || !app.role) return;
  app.mode = 'online';
  app.timed = app.net.timed;
  freshGame();
  settings.arena = (ARENAS.some((a) => a.id === app.net!.arena) ? app.net.arena : settings.arena) as ArenaId;
  setScreen('play');
}

function adoptNet(): void {
  if (!app.net) return;
  const want = app.net.ucis;
  if (want.join('|') === app.game.ucis.join('|')) return;
  const prefix = want.length === app.game.ucis.length + 1 && app.game.ucis.every((u, i) => u === want[i]);
  if (prefix) {
    const mv = findLegal(app.game, want[want.length - 1]!);
    if (mv) commit(mv, false);
    return;
  }
  const game = newGame();
  try {
    playUcis(game, want);
  } catch {
    return;
  }
  app.game = game;
  app.log = want.slice();
  app.result = '';
  applyMusicFromStatus();
}

function leave(): void {
  link?.destroy();
  link = null;
  thinkToken++;
  app.thinking = 0;
  app.duel = null;
  setScreen('title');
}

function skipOverlay(): void {
  if (!app.duel) return;
  const playing = screen === 'play';
  app.duel = null;
  if (playing) afterHit();
  markUi();
}

function bind(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-go]').forEach((el) => {
    el.addEventListener('click', () => {
      score.unlock();
      score.sfx('ui');
      const go = el.dataset.go as Screen;
      if (go === 'cpu' || go === 'local' || go === 'online' || go === 'gallery' || go === 'help' || go === 'settings' || go === 'title') setScreen(go);
    });
  });
  root.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    el.addEventListener('click', () => {
      const act = el.dataset.act;
      if (act === 'cpu-start') startCpu();
      if (act === 'local-start') startLocal();
      if (act === 'create') void createRoom();
      if (act === 'join') {
        const input = root.querySelector<HTMLInputElement>('#code');
        void joinRoom(input?.value ?? '');
      }
      if (act === 'copy') {
        const url = roomUrl(app.room, location.href, import.meta.env.BASE_URL);
        void navigator.clipboard?.writeText(url);
        app.note = 'Link copied.';
        markUi();
      }
      if (act === 'undo') undo();
      if (act === 'resign') {
        if (app.mode === 'online' && app.role && link) {
          link.send({ t: 'resign' });
          const res = reduceNet(app.net!, { t: 'resign' }, app.role);
          app.net = res.state;
        }
        app.result = app.mode === 'cpu' && app.human === 'b' ? 'You resigned. Dawn wins.' : 'You resigned.';
        markUi();
      }
      if (act === 'draw') {
        if (app.mode === 'local' || app.mode === 'cpu') {
          app.result = 'Draw agreed.';
          markUi();
        } else if (app.role && link && app.net) {
          link.send({ t: 'draw', kind: 'offer' });
          const res = reduceNet(app.net, { t: 'draw', kind: 'offer' }, app.role);
          app.net = res.state;
          if (app.net.result === 'draw') app.result = 'Draw agreed.';
          else app.note = 'Draw offered.';
          markUi();
        }
      }
      if (act === 'leave') leave();
      if (act === 'skip') skipOverlay();
      if (act === 'promo') {
        const uci = el.dataset.uci;
        const mv = app.promote?.find((m) => moveUci(m) === uci);
        if (mv) commit(mv, true);
      }
    });
  });
  root.querySelectorAll<HTMLElement>('[data-scene]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.scene ?? '';
      const brief = galleryBrief(id);
      if (!brief || !found.includes(id)) return;
      app.duel = startDuel(brief, performance.now());
      markUi();
    });
  });
  const reduce = root.querySelector<HTMLInputElement>('#reduce');
  reduce?.addEventListener('change', () => {
    settings.reduce = Boolean(reduce.checked);
    document.body.classList.toggle('reduce', settings.reduce);
    saveSettings(settings);
  });
  const music = root.querySelector<HTMLInputElement>('#music');
  music?.addEventListener('input', () => {
    settings.music = Number(music.value);
    score.setVolume(settings.music, settings.sfx);
    saveSettings(settings);
  });
  const sfx = root.querySelector<HTMLInputElement>('#sfx');
  sfx?.addEventListener('input', () => {
    settings.sfx = Number(sfx.value);
    score.setVolume(settings.music, settings.sfx);
    saveSettings(settings);
  });
  const freq = root.querySelector<HTMLSelectElement>('#freq');
  freq?.addEventListener('change', () => {
    settings.frequency = freq.value as Frequency;
    saveSettings(settings);
  });
  const arena = root.querySelector<HTMLSelectElement>('#arena');
  arena?.addEventListener('change', () => {
    settings.arena = arena.value as ArenaId;
    saveSettings(settings);
  });
  const level = root.querySelector<HTMLSelectElement>('#level');
  level?.addEventListener('change', () => {
    settings.level = level.value as LevelId;
    saveSettings(settings);
  });
  const human = root.querySelector<HTMLSelectElement>('#human');
  human?.addEventListener('change', () => {
    settings.human = human.value === 'b' ? 'b' : 'w';
    saveSettings(settings);
  });
  const timed = root.querySelector<HTMLInputElement>('#timed');
  timed?.addEventListener('change', () => {
    settings.timed = Boolean(timed.checked);
    saveSettings(settings);
  });
  const flip = root.querySelector<HTMLInputElement>('#flip');
  flip?.addEventListener('change', () => {
    settings.flip = Boolean(flip.checked);
    saveSettings(settings);
  });
}

function arenaOptions(): string {
  return ARENAS.map((a) => `<option value="${a.id}" ${settings.arena === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
}

function renderUi(): void {
  const overlay = app.duel ? 'duel' : app.promote ? 'promo' : '';
  const stamp = `${screen}|${overlay}|${app.result}|${app.note}|${app.room}|${app.log.length}|${found.length}|${app.thinking}|${app.banner}`;
  if (stamp === uiStamp) {
    const clocks = document.getElementById('clocks');
    if (clocks && app.timed) clocks.textContent = `${fmt(app.clock.w)}  ·  ${fmt(app.clock.b)}`;
    const linkLine = document.getElementById('link-line');
    if (linkLine && link) linkLine.textContent = link.debugLine();
    return;
  }
  uiStamp = stamp;
  const skip = overlay ? `<button id="skip" data-act="skip">Skip</button>` : '';
  ui.innerHTML = `${panel()}${skip}`;
  bind(ui);
}

function fmt(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function panel(): string {
  if (app.duel) return '';
  if (screen === 'title') {
    return `<div class="menu panel">
      <h1 class="logo">ChessAnime</h1>
      <p class="sub">Moonlit duels. Lanterns, ribbons, and a very serious fox.</p>
      <button class="primary" data-go="cpu">Play the CPU</button>
      <button data-go="local">Pass and play</button>
      <button data-go="online">Online duel</button>
      <button data-go="gallery">Cutscene gallery</button>
      <button data-go="help">How to play</button>
      <button data-go="settings">Settings</button>
      <p class="tiny">Build ${esc(__CA_BUILD__)}. Reduce flashing starts off.</p>
    </div>`;
  }
  if (screen === 'help') {
    return `<div class="menu panel help">
      <h2>How to play</h2>
      <p>Normal chess. Click a piece, then a highlighted square. Pawns promote with a choice. Castling, en passant, check, checkmate, stalemate, threefold, the 50-move rule, and insufficient material are all enforced.</p>
      <p><strong>CPU</strong> has five moods, from Lantern (daydreams) to Eclipse (thinks). <strong>Pass and play</strong> is one device. <strong>Online</strong> uses a room code or link: WebRTC if it can, a public MQTT relay if it cannot. No server of ours.</p>
      <p>A capture, check, castle, or promotion plays a short versus duel when the cutscene setting allows it. The scene names the pieces and the move, like WHITE PAWN takes BLACK QUEEN, exd5. Click, tap, or any key skips. The gallery remembers matchups on this browser.</p>
      <p>Music follows the board: captures darken the score, quiet stretches drift into elevator classical, a lone king gets a chill, a new queen gets a fanfare.</p>
      <p>Keys: any key skips a duel, Esc leaves when nothing is playing, U undoes in local and CPU games.</p>
      <button data-go="title">Back</button>
    </div>`;
  }
  if (screen === 'settings') {
    return `<div class="menu panel">
      <h2>Settings</h2>
      <label class="check"><input id="reduce" type="checkbox" ${settings.reduce ? 'checked' : ''}/> Reduce flashing &amp; motion</label>
      <label class="slider">Music <input id="music" type="range" min="0" max="1" step="0.01" value="${settings.music}"/></label>
      <label class="slider">Effects <input id="sfx" type="range" min="0" max="1" step="0.01" value="${settings.sfx}"/></label>
      <label class="slider">Cutscenes
        <select id="freq">
          ${['often', 'normal', 'rare', 'off'].map((f) => `<option ${settings.frequency === f ? 'selected' : ''}>${f}</option>`).join('')}
        </select>
      </label>
      <label class="slider">Arena <select id="arena">${arenaOptions()}</select></label>
      <p class="tiny">Often is every other move, normal about every 3 or 4, rare about every 10, off never. Quiet moves wait so the next capture can play. Reduce flashing starts off. Turn it on to drop screen shake, speed lines, flashes, and impact frames. The duel still plays.</p>
      <button data-go="title">Back</button>
    </div>`;
  }
  if (screen === 'gallery') {
    const catalog = galleryCatalog();
    const knownIds = new Set(catalog.map((row) => row.id));
    const seen = found.filter((id) => knownIds.has(id));
    const ordered = [...catalog].sort((a, b) => Number(found.includes(b.id)) - Number(found.includes(a.id)));
    const cards = ordered.map((row) => {
      const known = found.includes(row.id);
      return `<button class="card ${known ? '' : 'lock'}" data-scene="${esc(row.id)}">${known ? esc(row.title) : 'Undiscovered'}<small>${esc(row.group)}</small></button>`;
    }).join('');
    return `<div class="menu panel" style="width:min(860px,calc(100% - 24px))">
      <h2>Gallery</h2>
      <p class="tiny">${seen.length} / ${catalog.length} matchups discovered on this browser.</p>
      <div class="grid">${cards}</div>
      <button data-go="title">Back</button>
    </div>`;
  }
  if (screen === 'cpu') {
    return `<div class="menu panel">
      <h2>CPU</h2>
      <label class="slider">Difficulty
        <select id="level">${LEVELS.map((l) => `<option value="${l.id}" ${settings.level === l.id ? 'selected' : ''}>${esc(l.name)} — ${esc(l.blurb)}</option>`).join('')}</select>
      </label>
      <label class="slider">You play <select id="human"><option value="w" ${settings.human === 'w' ? 'selected' : ''}>Dawn (White)</option><option value="b" ${settings.human === 'b' ? 'selected' : ''}>Eclipse (Black)</option></select></label>
      <label class="slider">Arena <select id="arena">${arenaOptions()}</select></label>
      <label class="check"><input id="timed" type="checkbox" ${settings.timed ? 'checked' : ''}/> 10 minute clocks</label>
      <button class="primary" data-act="cpu-start">Start</button>
      <button data-go="title">Back</button>
    </div>`;
  }
  if (screen === 'local') {
    return `<div class="menu panel">
      <h2>Pass and play</h2>
      <label class="slider">Arena <select id="arena">${arenaOptions()}</select></label>
      <label class="check"><input id="flip" type="checkbox" ${settings.flip ? 'checked' : ''}/> Flip the board each turn</label>
      <label class="check"><input id="timed" type="checkbox" ${settings.timed ? 'checked' : ''}/> 10 minute clocks</label>
      <button class="primary" data-act="local-start">Start</button>
      <button data-go="title">Back</button>
    </div>`;
  }
  if (screen === 'online') {
    const url = app.room ? roomUrl(app.room, location.href, import.meta.env.BASE_URL) : '';
    return `<div class="menu panel">
      <h2>Online</h2>
      <p class="tiny">Share a code. Phones connect with WebRTC when they can, and with a public MQTT relay when they cannot. No account, no game server.</p>
      <label class="slider">Host plays <select id="human"><option value="w" ${settings.human === 'w' ? 'selected' : ''}>Dawn (White)</option><option value="b" ${settings.human === 'b' ? 'selected' : ''}>Eclipse (Black)</option></select></label>
      <label class="slider">Arena <select id="arena">${arenaOptions()}</select></label>
      <label class="check"><input id="timed" type="checkbox" ${settings.timed ? 'checked' : ''}/> 10 minute clocks (shown locally)</label>
      <button class="primary" data-act="create">Create room</button>
      <div class="row">
        <input id="code" maxlength="32" placeholder="Code or link" aria-label="Room code" value="${esc(app.room ? prettyCode(app.room) : '')}"/>
        <button data-act="join">Join</button>
      </div>
      ${app.room ? `<p class="tiny">Code <strong>${esc(prettyCode(app.room))}</strong></p><p class="tiny">${esc(url)}</p><button data-act="copy">Copy link</button>` : ''}
      <p class="tiny" id="link-line">${esc(app.note || (link ? link.debugLine() : ''))}</p>
      <button data-go="title">Back</button>
    </div>`;
  }
  const st = status(app.game);
  const check = st.kind === 'check' ? 'Check. ' : '';
  const names = app.mode === 'cpu'
    ? (app.human === 'w' ? 'You · Dawn' : characterByPiece('K').name) + ' vs ' + (app.human === 'b' ? 'You · Eclipse' : levelById(app.level).name)
    : 'Dawn vs Eclipse';
  const promo = app.promote
    ? `<div class="row">${app.promote.map((m) => {
        const piece = m.promotion === 'q' ? 'Q' : m.promotion === 'r' ? 'R' : m.promotion === 'b' ? 'B' : 'N';
        const who = characterByPiece(app.game.turn === 'w' ? piece : piece.toLowerCase());
        return `<button data-act="promo" data-uci="${moveUci(m)}">${esc(who.name)}</button>`;
      }).join('')}</div>`
    : '';
  return `<div class="side panel">
    <h2>ChessAnime</h2>
    <p class="tiny">${esc(names)}</p>
    <p class="tiny" id="clocks">${app.timed ? `${fmt(app.clock.w)}  ·  ${fmt(app.clock.b)}` : 'Untimed'}</p>
    <div class="banner">${esc(check + (app.result || app.banner))}</div>
    ${app.thinking ? `<p class="tiny">${esc(levelById(app.level).name)} is thinking…</p>` : ''}
    ${promo}
    <p class="log">${esc(app.log.slice(-8).join('  '))}</p>
    <div class="row">
      ${app.mode !== 'online' ? '<button data-act="undo">Undo</button>' : ''}
      <button data-act="draw">Draw</button>
      <button data-act="resign">Resign</button>
      <button data-act="leave">Menu</button>
    </div>
    <p class="tiny">${esc(app.note)}</p>
  </div>`;
}

canvas.addEventListener('pointerdown', (ev) => {
  void score.unlock();
  if (app.duel) {
    skipOverlay();
    return;
  }
  if (screen !== 'play' || !myTurn()) return;
  const rect = canvas.getBoundingClientRect();
  const sq = squareAt(geom, ev.clientX - rect.left, ev.clientY - rect.top, boardFlip());
  if (sq == null) return;
  const piece = app.game.board[sq];
  if (app.selected == null) {
    if (piece && colorOf(piece) === app.game.turn) {
      app.selected = sq;
      app.legal = legalMoves(app.game).filter((m) => m.from === sq);
      markUi();
    }
    return;
  }
  const options = app.legal.filter((m) => m.to === sq);
  if (!options.length) {
    if (piece && colorOf(piece) === app.game.turn) {
      app.selected = sq;
      app.legal = legalMoves(app.game).filter((m) => m.from === sq);
    } else {
      app.selected = null;
      app.legal = [];
    }
    markUi();
    return;
  }
  if (options.length > 1 && options.every((m) => m.promotion)) {
    app.promote = options;
    markUi();
    return;
  }
  commit(options[0]!, true);
});

window.addEventListener('keydown', (ev) => {
  if (app.duel) {
    if (ev.key === 'Shift' || ev.key === 'Control' || ev.key === 'Alt' || ev.key === 'Meta') return;
    ev.preventDefault();
    skipOverlay();
    return;
  }
  if (ev.key === 'Escape') {
    if (screen === 'play') leave();
    else setScreen('title');
  }
  if ((ev.key === 'u' || ev.key === 'U') && screen === 'play') undo();
});

function resize(): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();
document.body.classList.toggle('reduce', settings.reduce);
score.setVolume(settings.music, settings.sfx);
applyMusicFromStatus();

function frame(now: number): void {
  const dt = Math.min(50, now - app.last);
  app.last = now;
  if (screen === 'play' && app.timed && !app.duel && !app.anim && !app.result) {
    const side = app.game.turn;
    app.clock[side] = Math.max(0, app.clock[side] - dt);
    if (app.clock[side] === 0 && !app.result) {
      app.result = side === 'w' ? 'Dawn flagged. Eclipse wins.' : 'Eclipse flagged. Dawn wins.';
      markUi();
    }
  }
  if (app.anim) {
    app.anim.t += dt / (settings.reduce ? 80 : 170);
    if (app.anim.t >= 1) onAnimDone();
  }
  if (app.shake > 0) app.shake *= settings.reduce ? 0 : 0.9;
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.clearRect(0, 0, w, h);
  if (app.duel) {
    const res = drawDuel(ctx, w, h, app.duel, now, settings.reduce, settings.arena);
    if (res.sfx) score.sfx(res.sfx);
    if (res.done) {
      const fromGallery = screen !== 'play';
      app.duel = null;
      if (!fromGallery) afterHit();
      markUi();
    }
  } else if (screen === 'play') {
    geom = layoutBoard(w, h);
    drawWorld(ctx, w, h, {
      game: app.game,
      geom,
      arena: settings.arena,
      time: now / 1000,
      reduce: settings.reduce,
      flip: boardFlip(),
      selected: app.selected,
      legal: app.legal,
      lastFrom: app.lastFrom,
      lastTo: app.lastTo,
      shake: app.shake,
      anim: app.anim,
      hide: null,
    });
  } else {
    drawArena(ctx, w, h, settings.arena, now / 1000, settings.reduce);
  }
  renderUi();
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(location.search);
const roomParam = params.get('room');
if (roomParam) {
  setScreen('online');
  void joinRoom(roomParam);
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const base = import.meta.env.BASE_URL;
  void navigator.serviceWorker.register(`${base}sw.js`).catch(() => undefined);
}

type Hook = {
  startCpu: () => void;
  startLocal: () => void;
  screen: (name: Screen) => void;
  play: (ucis: string[]) => void;
  load: (fen: string) => void;
  tune: (opts: { frequency?: Frequency; lastCut?: number }) => void;
  cut: (id: string) => void;
  fight: () => void;
  demo: (name: string, at?: number) => void;
  square: (name: string) => { x: number; y: number } | null;
  settings: Settings;
  game: () => Game;
  artReady: () => Promise<boolean>;
};

function showDuel(name: string, at = 0): void {
  if (screen !== 'play') startCpu();
  thinkToken++;
  app.thinking = 0;
  app.anim = null;
  const brief = demoBrief(name);
  app.duel = startDuel(brief, performance.now() - at * 1000);
  markUi();
}

const hook: Hook = {
  startCpu,
  startLocal,
  screen: setScreen,
  play(ucis: string[]) {
    startCpu();
    app.game = newGame();
    playUcis(app.game, ucis);
    app.log = ucis.slice();
    app.human = 'w';
    thinkToken++;
    app.thinking = 0;
    applyMusicFromStatus();
    markUi();
  },
  load(fen: string) {
    startCpu();
    app.game = loadFen(fen);
    app.log = [];
    app.human = 'w';
    thinkToken++;
    app.thinking = 0;
    app.anim = null;
    app.duel = null;
    applyMusicFromStatus();
    markUi();
  },
  tune(opts) {
    if (opts.frequency) settings.frequency = opts.frequency;
    if (opts.lastCut != null) app.lastCut = opts.lastCut;
  },
  cut() {
    showDuel('castle', 0.4);
  },
  fight() {
    showDuel('pawn-queen', 0.6);
  },
  demo: showDuel,
  square(name: string) {
    const sq = parseSq(name);
    if (sq < 0) return null;
    const g = layoutBoard(window.innerWidth, window.innerHeight);
    const flip = boardFlip();
    const file = sq & 7;
    const rank = sq >> 3;
    const sx = flip ? 7 - file : file;
    const sy = flip ? rank : 7 - rank;
    return { x: g.x + (sx + 0.5) * g.cell, y: g.y + (sy + 0.5) * g.cell };
  },
  settings,
  game: () => app.game,
  artReady: () => Promise.all([whenArtReady(), whenFightersReady()]).then(() => true),
};

(window as unknown as { __CA: Hook }).__CA = hook;

requestAnimationFrame(frame);
void loadArtPack();
void loadFighters();
