export type ParticleKind = 'spark' | 'dust' | 'petal' | 'slash';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  kind: ParticleKind;
  on: boolean;
}

export function makePool(count = 72): Particle[] {
  return Array.from({ length: count }, () => ({
    x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, kind: 'spark' as ParticleKind, on: false,
  }));
}

export function spawnBurst(
  pool: Particle[],
  kind: ParticleKind,
  x: number,
  y: number,
  count: number,
): void {
  let left = count;
  for (const p of pool) {
    if (left <= 0) return;
    if (p.on) continue;
    left -= 1;
    const angle = Math.random() * Math.PI * 2;
    const speed = kind === 'slash' ? 180 + Math.random() * 220 : 40 + Math.random() * 140;
    p.on = true;
    p.kind = kind;
    p.x = x + (Math.random() - 0.5) * 16;
    p.y = y + (Math.random() - 0.5) * 12;
    p.vx = Math.cos(angle) * speed * (kind === 'dust' ? 0.45 : 1);
    p.vy = Math.sin(angle) * speed * (kind === 'petal' ? 0.35 : 0.7) - (kind === 'spark' ? 40 : 0);
    p.life = kind === 'slash' ? 0.16 : kind === 'spark' ? 0.35 : 0.7;
    p.max = p.life;
  }
}

export function stepParticles(pool: Particle[], dt: number): void {
  const step = Math.min(0.05, dt);
  for (const p of pool) {
    if (!p.on) continue;
    p.life -= step;
    if (p.life <= 0) {
      p.on = false;
      continue;
    }
    p.x += p.vx * step;
    p.y += p.vy * step;
    if (p.kind === 'dust' || p.kind === 'petal') p.vy += 280 * step;
    if (p.kind === 'petal') p.vx += Math.sin(p.life * 18) * 20 * step;
    if (p.kind === 'slash') p.vx *= 0.92;
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, pool: Particle[]): void {
  for (const p of pool) {
    if (!p.on) continue;
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a;
    if (p.kind === 'spark') {
      ctx.fillStyle = '#fff1c4';
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    } else if (p.kind === 'dust') {
      ctx.fillStyle = '#c4a574';
      ctx.fillRect(p.x - 3, p.y - 2, 6, 4);
    } else if (p.kind === 'petal') {
      ctx.fillStyle = '#f2a0b8';
      ctx.fillRect(p.x - 3, p.y - 2, 6, 3);
    } else {
      ctx.strokeStyle = '#fff6ea';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  amount: number,
): void {
  if (amount <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 241, 196, ${Math.min(0.55, amount)})`;
  ctx.lineWidth = 2;
  const drift = (time * 420) % 80;
  for (let i = 0; i < 8; i++) {
    const y = ((i + 1) / 9) * h;
    const x = ((i * 97 + drift) % (w * 0.7));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 36 + amount * 40, y + 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFlash(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.fillStyle = `rgba(255, 244, 214, ${Math.min(0.72, alpha)})`;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
