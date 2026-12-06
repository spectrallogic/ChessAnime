import type { MotifId, MusicMix, Stem } from './music';

const STEMS: Stem[] = ['bass', 'harmony', 'melody', 'pulse', 'tension', 'brass', 'scare', 'elevator', 'fanfare'];

type Pat = number[];

/** Eighth-note loops. 0 is a rest. Short public-domain cells, arranged here. */
const LOOPS: Record<MotifId, Partial<Record<Stem, Pat>>> = {
  air: {
    bass: [48, 0, 0, 0, 43, 0, 0, 0, 45, 0, 0, 0, 41, 0, 0, 0],
    harmony: [60, 0, 64, 0, 67, 0, 64, 0, 65, 0, 69, 0, 67, 0, 64, 0],
    melody: [76, 0, 74, 72, 71, 0, 72, 74, 76, 0, 0, 74, 72, 0, 71, 0],
  },
  spring: {
    bass: [48, 0, 55, 0, 52, 0, 53, 0, 48, 0, 55, 0, 47, 0, 43, 0],
    harmony: [64, 67, 72, 0, 72, 67, 64, 0, 65, 69, 72, 0, 69, 65, 62, 0],
    melody: [79, 0, 76, 79, 84, 0, 79, 76, 77, 0, 74, 77, 81, 0, 77, 74],
    pulse: [0, 0, 42, 0, 0, 0, 42, 0, 0, 0, 42, 0, 0, 42, 0, 42],
  },
  fate: {
    bass: [43, 43, 43, 39, 0, 0, 0, 0, 43, 43, 43, 39, 0, 0, 46, 0],
    harmony: [58, 0, 62, 0, 67, 0, 62, 0, 58, 0, 63, 0, 67, 0, 70, 0],
    melody: [70, 0, 70, 70, 66, 0, 0, 0, 75, 0, 74, 70, 68, 0, 66, 0],
    brass: [58, 0, 0, 0, 55, 0, 0, 0, 58, 0, 62, 0, 63, 0, 0, 0],
    tension: [75, 0, 76, 0, 75, 0, 0, 0, 78, 0, 77, 0, 75, 0, 0, 0],
    pulse: [43, 0, 43, 0, 43, 0, 39, 0, 43, 0, 43, 0, 46, 0, 39, 0],
  },
  mountain: {
    bass: [42, 42, 49, 42, 42, 42, 49, 42, 44, 44, 51, 44, 41, 41, 49, 41],
    melody: [66, 0, 69, 66, 73, 0, 69, 66, 68, 0, 71, 68, 75, 0, 71, 66],
    brass: [54, 0, 57, 0, 61, 0, 57, 0, 56, 0, 59, 0, 63, 0, 59, 0],
    pulse: [42, 0, 42, 42, 0, 42, 42, 0, 42, 0, 42, 42, 0, 42, 49, 0],
    tension: [73, 0, 0, 74, 0, 0, 73, 0, 75, 0, 0, 73, 0, 0, 70, 0],
  },
  mars: {
    bass: [43, 0, 43, 0, 43, 43, 0, 43, 0, 43, 43, 0, 43, 0, 0, 0],
    scare: [43, 0, 44, 0, 43, 0, 44, 0, 43, 0, 42, 0, 44, 0, 43, 0],
    tension: [70, 0, 71, 0, 70, 0, 68, 0, 67, 0, 68, 0, 70, 0, 71, 0],
    pulse: [43, 0, 0, 43, 0, 43, 0, 0, 43, 0, 43, 0, 43, 0, 0, 36, 0],
    brass: [55, 0, 0, 0, 55, 0, 0, 58, 0, 0, 55, 0, 0, 0, 51, 0],
  },
  aquarium: {
    bass: [41, 0, 0, 48, 0, 0, 45, 0, 0, 43, 0, 0, 41, 0, 0, 0],
    harmony: [60, 64, 67, 72, 0, 71, 67, 64, 65, 69, 72, 76, 0, 74, 69, 65],
    melody: [79, 0, 81, 0, 84, 0, 81, 0, 76, 0, 77, 0, 79, 0, 77, 0],
  },
  promenade: {
    bass: [46, 0, 0, 46, 0, 53, 0, 0, 48, 0, 0, 48, 0, 55, 0, 0],
    harmony: [58, 0, 62, 65, 0, 62, 0, 58, 60, 0, 65, 69, 0, 65, 0, 60],
    melody: [70, 0, 0, 74, 0, 0, 77, 0, 74, 0, 70, 0, 65, 0, 70, 0],
    brass: [58, 0, 0, 0, 62, 0, 0, 0, 65, 0, 0, 0, 62, 0, 0, 0],
  },
  macabre: {
    bass: [44, 0, 44, 51, 0, 44, 0, 42, 44, 0, 44, 51, 0, 47, 0, 42],
    harmony: [63, 0, 68, 0, 72, 0, 68, 0, 65, 0, 68, 0, 73, 0, 68, 0],
    melody: [75, 0, 80, 0, 78, 75, 0, 73, 75, 0, 78, 0, 80, 0, 75, 0],
    tension: [80, 0, 81, 0, 80, 0, 78, 0, 0, 0, 81, 0, 80, 0, 0, 0],
  },
  elevator: {
    bass: [48, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 46, 0, 0, 0],
    elevator: [64, 0, 67, 0, 72, 0, 67, 0, 65, 0, 69, 0, 72, 0, 69, 0],
    harmony: [60, 0, 0, 64, 0, 0, 67, 0, 65, 0, 0, 69, 0, 0, 65, 0],
    melody: [72, 0, 0, 0, 76, 0, 0, 0, 74, 0, 0, 0, 72, 0, 0, 0],
  },
  fanfare: {
    fanfare: [72, 0, 76, 0, 79, 0, 84, 0, 84, 0, 79, 0, 76, 84, 0, 0],
    brass: [60, 0, 64, 0, 67, 0, 72, 0, 72, 0, 67, 0, 64, 67, 0, 0],
    bass: [48, 0, 0, 48, 0, 0, 43, 0, 48, 0, 0, 48, 0, 55, 0, 0],
    pulse: [48, 0, 0, 0, 48, 0, 0, 0, 36, 0, 48, 0, 0, 43, 0, 0],
    melody: [84, 0, 0, 0, 88, 0, 0, 84, 79, 0, 0, 76, 72, 0, 0, 0],
  },
  comic: {
    bass: [48, 0, 48, 0, 46, 0, 43, 0, 48, 0, 50, 0, 46, 0, 43, 0],
    melody: [72, 0, 70, 0, 72, 74, 0, 77, 0, 74, 0, 70, 72, 0, 0, 67],
    harmony: [60, 0, 64, 0, 67, 0, 64, 0, 65, 0, 69, 0, 65, 0, 62, 0],
    pulse: [0, 48, 0, 0, 48, 0, 36, 0, 0, 48, 0, 0, 43, 0, 48, 0],
    elevator: [76, 0, 0, 72, 0, 0, 74, 0, 0, 70, 0, 0, 72, 0, 0, 0],
  },
};

const TIMBRE: Record<Stem, { type: OscillatorType; filter: number; gain: number }> = {
  bass: { type: 'triangle', filter: 280, gain: 0.18 },
  harmony: { type: 'sine', filter: 900, gain: 0.07 },
  melody: { type: 'triangle', filter: 1400, gain: 0.09 },
  pulse: { type: 'square', filter: 220, gain: 0.05 },
  tension: { type: 'sawtooth', filter: 1600, gain: 0.035 },
  brass: { type: 'sawtooth', filter: 700, gain: 0.05 },
  scare: { type: 'sine', filter: 180, gain: 0.1 },
  elevator: { type: 'sine', filter: 1800, gain: 0.06 },
  fanfare: { type: 'sawtooth', filter: 1100, gain: 0.06 },
};

function midiHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export class Score {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private stems = new Map<Stem, GainNode>();
  private mix: MusicMix | null = null;
  private step = 0;
  private nextAt = 0;
  private volume = 0.65;
  private sfxVolume = 0.8;
  private timer = 0;

  async unlock(): Promise<void> {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') await ctx.resume();
    this.arm();
  }

  setVolume(music: number, sfx: number): void {
    this.volume = music;
    this.sfxVolume = sfx;
    if (this.master) this.master.gain.value = music;
    if (this.sfxGain) this.sfxGain.gain.value = sfx;
  }

  setMix(mix: MusicMix): void {
    this.mix = mix;
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const stem of STEMS) {
      const node = this.stems.get(stem);
      if (!node) continue;
      const target = Math.max(0, Math.min(1, mix.gains[stem] ?? 0));
      node.gain.cancelScheduledValues(now);
      node.gain.setTargetAtTime(target, now, 0.45);
    }
  }

  stop(): void {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
    void this.ctx?.suspend();
  }

  private ensure(): AudioContext {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = this.volume;
    master.connect(ctx.destination);
    const sfx = ctx.createGain();
    sfx.gain.value = this.sfxVolume;
    sfx.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    this.sfxGain = sfx;
    for (const stem of STEMS) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master);
      this.stems.set(stem, g);
    }
    return ctx;
  }

  private arm(): void {
    if (this.timer) return;
    const ctx = this.ensure();
    this.nextAt = ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.pump(), 80);
    this.pump();
  }

  private pump(): void {
    const ctx = this.ctx;
    const mix = this.mix;
    if (!ctx || !mix || ctx.state !== 'running') return;
    const eighth = 60 / Math.max(48, mix.tempo) / 2;
    const horizon = ctx.currentTime + 0.28;
    const loop = LOOPS[mix.motif];
    while (this.nextAt < horizon) {
      for (const stem of STEMS) {
        const pat = loop[stem];
        if (!pat) continue;
        const midi = pat[this.step % pat.length] ?? 0;
        if (midi > 0) this.blip(stem, midi, this.nextAt, eighth * 1.8);
      }
      this.step++;
      this.nextAt += eighth;
    }
  }

  private blip(stem: Stem, midi: number, time: number, dur: number): void {
    const ctx = this.ctx;
    const dest = this.stems.get(stem);
    if (!ctx || !dest) return;
    const timbre = TIMBRE[stem];
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = timbre.type;
    osc.frequency.setValueAtTime(midiHz(midi), time);
    if (stem === 'elevator') {
      osc.frequency.exponentialRampToValueAtTime(midiHz(midi) * 1.01, time + dur * 0.5);
    }
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(timbre.filter, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(timbre.gain, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  sfx(kind: 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'ui' | 'ko'): void {
    const ctx = this.ctx;
    const dest = this.sfxGain;
    if (!ctx || !dest || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(dest);
    gain.gain.setValueAtTime(0.0001, now);
    if (kind === 'move') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === 'capture' || kind === 'ko') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'ko' ? 440 : 180, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.1, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (kind === 'check') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (kind === 'castle') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (kind === 'promote') {
      osc.type = 'triangle';
      const notes = [523, 659, 784, 1046];
      notes.forEach((hz, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.07, now + i * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.2);
        o.connect(g);
        g.connect(dest);
        o.start(now + i * 0.08);
        o.stop(now + i * 0.08 + 0.22);
      });
      osc.disconnect();
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(740, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }
}
