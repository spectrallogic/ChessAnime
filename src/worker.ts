import { newGame, playUcis } from './chess';
import { search } from './ai';

export interface ThinkRequest {
  id: number;
  ucis: string[];
  depth: number;
  ms: number;
  randomness: number;
  blunder: number;
  seed: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

self.onmessage = (event: MessageEvent<ThinkRequest>) => {
  const msg = event.data;
  try {
    const game = newGame();
    playUcis(game, msg.ucis);
    const result = search(game, {
      depth: msg.depth,
      ms: msg.ms,
      randomness: msg.randomness,
      blunder: msg.blunder,
      rnd: mulberry32(msg.seed || 1),
    });
    self.postMessage({ id: msg.id, uci: result.uci, score: result.score, depth: result.depth });
  } catch {
    self.postMessage({ id: msg.id, uci: '', score: 0, depth: 0 });
  }
};
