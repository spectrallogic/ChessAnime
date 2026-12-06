import type { ArenaId } from './roster';

interface Layer {
  canvas: HTMLCanvasElement;
  speed: number;
}

const cache = new Map<string, Layer[]>();

function buf(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, s, s);
}

function hill(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, s: number): void {
  ctx.fillStyle = color;
  for (let iy = 0; iy <= r; iy += s) {
    const half = Math.sqrt(Math.max(0, r * r - (iy - r) * (iy - r)));
    ctx.fillRect((x - half) | 0, (y - r + iy) | 0, Math.max(s, half * 2), s);
  }
}

function shrineLayers(w: number, h: number): Layer[] {
  const s = w < 900 ? 2 : 3;
  const sky = buf(w, h);
  const g = sky.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#14102a');
  g.addColorStop(0.45, '#2a2158');
  g.addColorStop(1, '#3a2048');
  sky.fillStyle = g;
  sky.fillRect(0, 0, w, h);
  // moon
  sky.fillStyle = '#fff1c8';
  sky.beginPath();
  sky.arc(w * 0.78, h * 0.22, Math.min(w, h) * 0.1, 0, Math.PI * 2);
  sky.fill();
  sky.fillStyle = '#ffe08a';
  sky.beginPath();
  sky.arc(w * 0.78 - 8, h * 0.22 - 6, Math.min(w, h) * 0.08, 0, Math.PI * 2);
  sky.fill();
  for (let i = 0; i < 40; i++) px(sky, (i * 97) % w, (i * 53) % (h * 0.5), s, i % 3 ? '#f7f1ff' : '#ffe7a8');

  const far = buf(w, h);
  far.fillStyle = '#1c1638';
  hill(far, w * 0.2, h * 0.72, h * 0.28, '#241a40', s);
  hill(far, w * 0.7, h * 0.78, h * 0.34, '#1a1434', s);
  // torii
  const tx = w * 0.5;
  const ty = h * 0.38;
  far.fillStyle = '#c44858';
  far.fillRect(tx - w * 0.18, ty, w * 0.36, s * 3);
  far.fillRect(tx - w * 0.16, ty + s * 5, w * 0.32, s * 2);
  far.fillRect(tx - w * 0.14, ty, s * 3, h * 0.4);
  far.fillRect(tx + w * 0.12, ty, s * 3, h * 0.4);
  far.fillStyle = '#ffd0a8';
  far.fillRect(tx - w * 0.18, ty, w * 0.36, s);

  const mid = buf(w, h);
  for (let i = 0; i < 7; i++) {
    const x = ((i + 0.5) / 7) * w;
    tree(mid, x, h * 0.78, h * 0.34, s, '#3a2048', '#f2a0b8');
  }
  // lanterns
  for (const x of [w * 0.18, w * 0.82]) {
    mid.fillStyle = '#2a2030';
    mid.fillRect(x, h * 0.62, s * 2, h * 0.16);
    mid.fillStyle = '#ffb45a';
    mid.fillRect(x - s * 3, h * 0.58, s * 8, s * 6);
    mid.fillStyle = '#fff1c4';
    mid.fillRect(x - s, h * 0.6, s * 4, s * 3);
  }
  return [
    { canvas: sky.canvas, speed: 2 },
    { canvas: far.canvas, speed: 8 },
    { canvas: mid.canvas, speed: 16 },
  ];
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, s: number, trunk: string, leaf: string): void {
  ctx.fillStyle = trunk;
  ctx.fillRect(x - s, y - h * 0.35, s * 2, h * 0.35);
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.48, h * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd0e0';
  ctx.beginPath();
  ctx.arc(x - h * 0.06, y - h * 0.55, h * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

function naveLayers(w: number, h: number): Layer[] {
  const s = w < 900 ? 2 : 3;
  const sky = buf(w, h);
  const g = sky.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1a0c18');
  g.addColorStop(0.5, '#3a1028');
  g.addColorStop(1, '#240814');
  sky.fillStyle = g;
  sky.fillRect(0, 0, w, h);
  // rose window
  const cx = w * 0.5;
  const cy = h * 0.3;
  const r = Math.min(w, h) * 0.16;
  sky.fillStyle = '#4a1860';
  sky.beginPath();
  sky.arc(cx, cy, r, 0, Math.PI * 2);
  sky.fill();
  for (let i = 0; i < 8; i++) {
    sky.fillStyle = i % 2 ? '#ff8aa8' : '#7ec8ff';
    sky.beginPath();
    sky.moveTo(cx, cy);
    sky.arc(cx, cy, r * 0.86, (i / 8) * Math.PI * 2, ((i + 0.5) / 8) * Math.PI * 2);
    sky.fill();
  }
  sky.fillStyle = '#fff1c8';
  sky.beginPath();
  sky.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
  sky.fill();

  const mid = buf(w, h);
  mid.fillStyle = '#2a1020';
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * w + w * 0.04;
    mid.fillRect(x, h * 0.2, s * 6, h * 0.7);
    mid.fillStyle = '#3a1830';
    mid.fillRect(x, h * 0.18, s * 6, s * 4);
    mid.fillStyle = '#2a1020';
  }
  // candles
  for (let i = 0; i < 10; i++) {
    const x = (i + 0.5) / 10 * w;
    mid.fillStyle = '#f0d7a0';
    mid.fillRect(x, h * 0.72, s * 2, s * 6);
    mid.fillStyle = '#fff1c0';
    mid.fillRect(x, h * 0.7, s * 2, s * 2);
  }
  return [
    { canvas: sky.canvas, speed: 1 },
    { canvas: mid.canvas, speed: 6 },
  ];
}

function dojoLayers(w: number, h: number): Layer[] {
  const s = w < 900 ? 2 : 3;
  const sky = buf(w, h);
  const g = sky.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f7c9d4');
  g.addColorStop(0.4, '#f3d7c4');
  g.addColorStop(1, '#e7b8c4');
  sky.fillStyle = g;
  sky.fillRect(0, 0, w, h);
  sky.fillStyle = '#fff6ee';
  sky.fillRect(0, h * 0.42, w, h * 0.08);
  // beams
  sky.fillStyle = '#8a4a3a';
  sky.fillRect(0, h * 0.12, w, s * 3);
  sky.fillRect(0, h * 0.2, w, s * 2);
  for (let i = 0; i < 6; i++) sky.fillRect((i / 5) * w, 0, s * 3, h * 0.45);

  const mid = buf(w, h);
  // scrolls
  for (let i = 0; i < 4; i++) {
    const x = w * (0.15 + i * 0.22);
    mid.fillStyle = '#5a3030';
    mid.fillRect(x, h * 0.22, s * 10, s * 2);
    mid.fillStyle = '#fff1dc';
    mid.fillRect(x + s, h * 0.24, s * 8, h * 0.22);
    mid.fillStyle = '#c44858';
    mid.fillRect(x + s * 3, h * 0.3, s * 4, s);
  }
  // pond
  mid.fillStyle = '#4a88a8';
  mid.fillRect(0, h * 0.78, w, h * 0.22);
  mid.fillStyle = '#d7f4ff';
  for (let i = 0; i < 8; i++) mid.fillRect((i / 8) * w, h * 0.82 + (i % 2) * 6, w * 0.08, s);
  mid.fillStyle = '#f2a0b8';
  mid.beginPath();
  mid.ellipse(w * 0.3, h * 0.88, 16, 8, 0, 0, Math.PI * 2);
  mid.fill();
  return [
    { canvas: sky.canvas, speed: 3 },
    { canvas: mid.canvas, speed: 10 },
  ];
}

function abyssLayers(w: number, h: number): Layer[] {
  const sky = buf(w, h);
  const g = sky.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#070814');
  g.addColorStop(0.5, '#1a1040');
  g.addColorStop(1, '#0c1a38');
  sky.fillStyle = g;
  sky.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    sky.fillStyle = i % 5 === 0 ? '#fff1c8' : '#d7e4ff';
    sky.fillRect((i * 47) % w, (i * 29) % h, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
  }
  // aurora
  sky.globalAlpha = 0.35;
  sky.fillStyle = '#7dffc4';
  sky.beginPath();
  sky.ellipse(w * 0.4, h * 0.35, w * 0.3, h * 0.08, -0.3, 0, Math.PI * 2);
  sky.fill();
  sky.fillStyle = '#c9a6ff';
  sky.beginPath();
  sky.ellipse(w * 0.6, h * 0.42, w * 0.28, h * 0.06, 0.2, 0, Math.PI * 2);
  sky.fill();
  sky.globalAlpha = 1;

  const mid = buf(w, h);
  mid.fillStyle = '#241848';
  for (let i = 0; i < 5; i++) {
    const x = (i / 4) * w;
    const y = h * (0.62 + (i % 2) * 0.06);
    mid.beginPath();
    mid.ellipse(x, y, w * 0.12, h * 0.05, 0, 0, Math.PI * 2);
    mid.fill();
    mid.fillStyle = '#3a2868';
    mid.fillRect(x - 8, y, 16, h * 0.2);
    mid.fillStyle = '#241848';
  }
  return [
    { canvas: sky.canvas, speed: 4 },
    { canvas: mid.canvas, speed: 14 },
  ];
}

function bambooLayers(w: number, h: number): Layer[] {
  const s = w < 900 ? 2 : 3;
  const sky = buf(w, h);
  const g = sky.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0e2418');
  g.addColorStop(1, '#163828');
  sky.fillStyle = g;
  sky.fillRect(0, 0, w, h);
  const mid = buf(w, h);
  for (let i = 0; i < 14; i++) {
    const x = (i / 14) * w;
    mid.fillStyle = i % 2 ? '#1e6a3a' : '#145230';
    mid.fillRect(x, 0, s * 3, h);
    mid.fillStyle = '#8fd48a';
    for (let y = h * 0.1; y < h; y += h * 0.12) mid.fillRect(x - s * 4, y, s * 10, s);
  }
  mid.fillStyle = '#2a1810';
  mid.fillRect(0, h * 0.2, w, s * 3);
  return [
    { canvas: sky.canvas, speed: 2 },
    { canvas: mid.canvas, speed: 12 },
  ];
}

function build(id: ArenaId, w: number, h: number): Layer[] {
  if (id === 'nave') return naveLayers(w, h);
  if (id === 'dojo') return dojoLayers(w, h);
  if (id === 'abyss') return abyssLayers(w, h);
  if (id === 'bamboo') return bambooLayers(w, h);
  return shrineLayers(w, h);
}

export function drawArena(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: ArenaId,
  time: number,
  reduce: boolean,
): void {
  const key = `${id}:${w}x${h}`;
  let layers = cache.get(key);
  if (!layers) {
    layers = build(id, w, h);
    cache.set(key, layers);
    if (cache.size > 8) {
      const first = cache.keys().next().value;
      if (first) cache.delete(first);
    }
  }
  const drift = reduce ? 0.25 : 1;
  for (const layer of layers) {
    const shift = ((time * layer.speed * drift) % w + w) % w;
    ctx.drawImage(layer.canvas, -shift, 0);
    ctx.drawImage(layer.canvas, w - shift, 0);
  }
  drawWeather(ctx, w, h, id, time, reduce);
}

function drawWeather(ctx: CanvasRenderingContext2D, w: number, h: number, id: ArenaId, time: number, reduce: boolean): void {
  const n = reduce ? 10 : 22;
  const speed = reduce ? 12 : 28;
  ctx.save();
  if (id === 'shrine' || id === 'dojo') {
    for (let i = 0; i < n; i++) {
      const x = ((i * 137 + time * speed * (0.4 + (i % 5) * 0.08)) % (w + 40)) - 20;
      const y = ((i * 89 + time * speed) % (h + 30)) - 10;
      ctx.fillStyle = i % 2 ? '#ffd0e0' : '#fff6ee';
      ctx.fillRect(x, y, 3, 2);
    }
  } else if (id === 'bamboo') {
    ctx.strokeStyle = 'rgba(200,230,210,0.35)';
    ctx.lineWidth = 1;
    const drops = reduce ? 12 : 28;
    for (let i = 0; i < drops; i++) {
      const x = (i * 73 + time * 40) % w;
      const y = (i * 51 + time * (reduce ? 30 : 70)) % h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 1, y + 8);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const x = (i * 160 + Math.sin(time * 0.4 + i) * 10) % w;
      const y = (h * 0.3 + (i * 47) % (h * 0.5) + Math.sin(time + i) * 4);
      ctx.fillStyle = '#d7ff9a';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (id === 'nave') {
    for (let i = 0; i < 6; i++) {
      const x = (w * 0.15 + i * w * 0.14);
      const flicker = reduce ? 0 : Math.sin(time * 1.2 + i) * 1.5;
      ctx.fillStyle = '#fff1c0';
      ctx.fillRect(x, h * 0.66 + flicker, 2, 2);
    }
  } else if (id === 'abyss') {
    for (let i = 0; i < n; i++) {
      const x = (i * 113 + time * (reduce ? 4 : 10)) % w;
      const y = (i * 71 + time * 6) % h;
      ctx.fillStyle = '#f7f1ff';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.restore();
}
