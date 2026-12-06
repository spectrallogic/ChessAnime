import { findLegal, newGame, playUcis, type Color } from './chess';

export type Role = 'host' | 'guest';

export interface NetState {
  started: boolean;
  hostWhite: boolean;
  arena: string;
  timed: boolean;
  baseMs: number;
  ucis: string[];
  drawOffer: Role | null;
  /** `play` until the match ends by resign or an agreed draw. Rules draws are read from the chess game. */
  result: 'play' | 'resign-host' | 'resign-guest' | 'draw';
  names: { host: string; guest: string };
}

export type NetMessage =
  | { t: 'hello'; name: string }
  | { t: 'start'; hostWhite: boolean; arena: string; timed: boolean; baseMs: number; name: string }
  | { t: 'move'; uci: string; ply: number }
  | { t: 'resign' }
  | { t: 'draw'; kind: 'offer' | 'accept' | 'decline' }
  | { t: 'state'; ucis: string[] }
  | { t: 'ping' };

export function freshNet(): NetState {
  return {
    started: false,
    hostWhite: true,
    arena: 'shrine',
    timed: false,
    baseMs: 600_000,
    ucis: [],
    drawOffer: null,
    result: 'play',
    names: { host: 'Host', guest: 'Guest' },
  };
}

export function sideToMove(ply: number): Color {
  return ply % 2 === 0 ? 'w' : 'b';
}

export function rolePlays(state: NetState, role: Role): Color {
  if (state.hostWhite) return role === 'host' ? 'w' : 'b';
  return role === 'host' ? 'b' : 'w';
}

function replayOk(ucis: string[]): boolean {
  try {
    const game = newGame();
    playUcis(game, ucis);
    return true;
  } catch {
    return false;
  }
}

function copy(state: NetState): NetState {
  return {
    ...state,
    ucis: state.ucis.slice(),
    names: { ...state.names },
  };
}

/** Apply one network message. Illegal traffic is ignored and reported, never applied. */
export function reduceNet(state: NetState, msg: NetMessage, from: Role): { state: NetState; error?: string } {
  if (msg.t === 'ping') return { state };
  if (msg.t === 'hello') {
    const next = copy(state);
    const name = msg.name.trim().slice(0, 24) || (from === 'host' ? 'Host' : 'Guest');
    next.names[from] = name;
    return { state: next };
  }
  if (msg.t === 'start') {
    if (from !== 'host') return { state, error: 'only the host starts' };
    if (state.started) return { state, error: 'already started' };
    const next = copy(state);
    next.started = true;
    next.hostWhite = msg.hostWhite;
    next.arena = msg.arena || 'shrine';
    next.timed = msg.timed;
    next.baseMs = msg.baseMs > 0 ? msg.baseMs : 600_000;
    if (msg.name.trim()) next.names.host = msg.name.trim().slice(0, 24);
    next.ucis = [];
    next.result = 'play';
    next.drawOffer = null;
    return { state: next };
  }
  if (!state.started) return { state, error: 'match has not started' };
  if (state.result !== 'play' && msg.t !== 'state') return { state, error: 'match is over' };

  if (msg.t === 'resign') {
    const next = copy(state);
    next.result = from === 'host' ? 'resign-host' : 'resign-guest';
    next.drawOffer = null;
    return { state: next };
  }

  if (msg.t === 'draw') {
    const next = copy(state);
    if (msg.kind === 'offer') {
      if (next.drawOffer && next.drawOffer !== from) {
        next.result = 'draw';
        next.drawOffer = null;
      } else next.drawOffer = from;
      return { state: next };
    }
    if (msg.kind === 'accept') {
      if (next.drawOffer && next.drawOffer !== from) {
        next.result = 'draw';
        next.drawOffer = null;
        return { state: next };
      }
      return { state, error: 'no draw to accept' };
    }
    if (next.drawOffer && next.drawOffer !== from) next.drawOffer = null;
    return { state: next };
  }

  if (msg.t === 'state') {
    if (from !== 'host') return { state, error: 'guest cannot rewrite the game' };
    if (!Array.isArray(msg.ucis) || !replayOk(msg.ucis)) return { state, error: 'bad state' };
    const next = copy(state);
    next.ucis = msg.ucis.slice();
    return { state: next };
  }

  if (msg.t === 'move') {
    if (msg.ply !== state.ucis.length) return { state, error: 'ply mismatch' };
    if (rolePlays(state, from) !== sideToMove(state.ucis.length)) return { state, error: 'wrong turn' };
    const game = newGame();
    playUcis(game, state.ucis);
    const legal = findLegal(game, msg.uci);
    if (!legal) return { state, error: 'illegal move' };
    const next = copy(state);
    next.ucis = state.ucis.concat(msg.uci);
    next.drawOffer = null;
    return { state: next };
  }

  return { state, error: 'unknown message' };
}
